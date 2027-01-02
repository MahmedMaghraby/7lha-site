#!/bin/bash
cd /workspace/app
setsid nohup npm run build > /tmp/build_check.log 2>&1 < /dev/null &
sleep 1
echo launched
