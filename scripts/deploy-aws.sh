#!/usr/bin/env bash
# 一键部署到 AWS：Lambda（API，Function URL）+ Amplify Hosting（前端，手动部署）
# 前置：已配置 AWS CLI 凭证；需要 python3、curl。可重复执行（幂等）。
set -euo pipefail

REGION="${AWS_REGION:-ap-northeast-1}"
# Amplify 在 ap-northeast-1 会报 "maximum number of apps"（账号级限制），因此托管放在新加坡
AMPLIFY_REGION="${AMPLIFY_REGION:-ap-southeast-1}"
FN_NAME="${FN_NAME:-whistle-api}"
ROLE_NAME="${ROLE_NAME:-whistle-api-role}"
APP_NAME="${APP_NAME:-whistle}"
BRANCH="${BRANCH:-main}"
export AWS_DEFAULT_REGION="$REGION" AWS_PAGER=""

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
# 打包：make_zip <输出文件> <根目录> <路径...>
make_zip() {
  python3 - "$@" <<'PYEOF'
import sys, os, zipfile
out, base, *items = sys.argv[1:]
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    for item in items:
        full = os.path.join(base, item)
        if os.path.isdir(full):
            for d, _, files in os.walk(full):
                for f in files:
                    fp = os.path.join(d, f)
                    z.write(fp, os.path.relpath(fp, base))
        else:
            z.write(full, item)
PYEOF
}
ACCOUNT="$(aws sts get-caller-identity --query Account --output text)"

echo "==> 1/4 IAM 角色（仅 AWSLambdaBasicExecutionRole）"
if ! aws iam get-role --role-name "$ROLE_NAME" >/dev/null 2>&1; then
  aws iam create-role --role-name "$ROLE_NAME" --assume-role-policy-document '{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":"lambda.amazonaws.com"},"Action":"sts:AssumeRole"}]}' >/dev/null
  aws iam attach-role-policy --role-name "$ROLE_NAME" --policy-arn arn:aws:iam::aws:policy/service-role/AWSLambdaBasicExecutionRole
  sleep 10
fi
ROLE_ARN="arn:aws:iam::$ACCOUNT:role/$ROLE_NAME"

echo "==> 2/4 Lambda 函数 + Function URL"
make_zip "$TMP/lambda.zip" "$ROOT" package.json server
if aws lambda get-function --function-name "$FN_NAME" >/dev/null 2>&1; then
  aws lambda update-function-code --function-name "$FN_NAME" --zip-file "fileb://$TMP/lambda.zip" >/dev/null
  aws lambda wait function-updated --function-name "$FN_NAME"
else
  aws lambda create-function --function-name "$FN_NAME" --runtime nodejs22.x --architectures arm64 \
    --handler server/lambda.handler --memory-size 256 --timeout 15 --role "$ROLE_ARN" \
    --zip-file "fileb://$TMP/lambda.zip" >/dev/null
  aws lambda wait function-active --function-name "$FN_NAME"
  aws logs create-log-group --log-group-name "/aws/lambda/$FN_NAME" 2>/dev/null || true
fi
aws logs put-retention-policy --log-group-name "/aws/lambda/$FN_NAME" --retention-in-days 7

if ! FN_URL="$(aws lambda get-function-url-config --function-name "$FN_NAME" --query FunctionUrl --output text 2>/dev/null)"; then
  FN_URL="$(aws lambda create-function-url-config --function-name "$FN_NAME" --auth-type NONE --query FunctionUrl --output text)"
  aws lambda add-permission --function-name "$FN_NAME" --statement-id FunctionURLAllowPublicAccess \
    --action lambda:InvokeFunctionUrl --principal '*' --function-url-auth-type NONE >/dev/null
  aws lambda add-permission --function-name "$FN_NAME" --statement-id FunctionURLInvokeAllowPublic \
    --action lambda:InvokeFunction --principal '*' --invoked-via-function-url >/dev/null
fi
FN_URL="${FN_URL%/}"
echo "    API: $FN_URL"

echo "==> 3/4 Amplify 应用与分支"
RULES="[{\"source\":\"/api/<*>\",\"target\":\"$FN_URL/api/<*>\",\"status\":\"200\"}]"
APP_ID="$(aws amplify --region "$AMPLIFY_REGION" list-apps --query "apps[?name=='$APP_NAME'].appId | [0]" --output text)"
if [ "$APP_ID" = "None" ] || [ -z "$APP_ID" ]; then
  APP_ID="$(aws amplify --region "$AMPLIFY_REGION" create-app --name "$APP_NAME" --platform WEB --custom-rules "$RULES" --query app.appId --output text)"
else
  aws amplify --region "$AMPLIFY_REGION" update-app --app-id "$APP_ID" --custom-rules "$RULES" >/dev/null
fi
aws amplify --region "$AMPLIFY_REGION" get-branch --app-id "$APP_ID" --branch-name "$BRANCH" >/dev/null 2>&1 || \
  aws amplify --region "$AMPLIFY_REGION" create-branch --app-id "$APP_ID" --branch-name "$BRANCH" --stage PRODUCTION >/dev/null

echo "==> 4/4 手动部署 public/"
make_zip "$TMP/site.zip" "$ROOT/public" .
read -r JOB_ID UPLOAD_URL < <(aws amplify --region "$AMPLIFY_REGION" create-deployment --app-id "$APP_ID" --branch-name "$BRANCH" --query '[jobId,zipUploadUrl]' --output text)
curl -fsS -X PUT -H "Content-Type: application/zip" --data-binary "@$TMP/site.zip" "$UPLOAD_URL" >/dev/null
aws amplify --region "$AMPLIFY_REGION" start-deployment --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB_ID" >/dev/null
for _ in $(seq 1 30); do
  STATUS="$(aws amplify --region "$AMPLIFY_REGION" get-job --app-id "$APP_ID" --branch-name "$BRANCH" --job-id "$JOB_ID" --query job.summary.status --output text)"
  [ "$STATUS" = "SUCCEED" ] && break
  [ "$STATUS" = "FAILED" ] && { echo "部署失败" >&2; exit 1; }
  sleep 3
done
echo "完成：https://$BRANCH.$APP_ID.amplifyapp.com"
