#!/bin/sh
set -e

API_URL=$(echo "${API_URL}" | sed 's|/$||g')
HEALTH_CHECK_URL=$(echo "${HEALTH_CHECK_URL}" | sed 's|/$||g')
export API_URL

if [ -z "${API_URL}" ]; then
    echo "ERROR: API_URL is not set (e.g. http://springboot-service:8082/app-project)"
    exit 1
fi

# Wait (bounded) for the backend, but never block the frontend forever:
# in Kubernetes the backend may start after the frontend.
if [ -n "${HEALTH_CHECK_URL}" ]; then
    echo "Performing health check on: ${HEALTH_CHECK_URL}"
    i=0
    until curl --fail -s -o /dev/null "${HEALTH_CHECK_URL}"; do
        i=$((i + 1))
        if [ "$i" -ge 30 ]; then
            echo "WARNING: backend health check still failing on ${HEALTH_CHECK_URL}; starting Nginx anyway."
            break
        fi
        sleep 2
    done
fi

envsubst '${API_URL}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf

exec nginx -g 'daemon off;'
