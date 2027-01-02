#!/bin/sh
case "$1" in
  *sername*) echo "x-access-token" ;;
  *) cat /home/sandbox/.vault/github-token-for-mahmedmaghraby-7lha-site-7e204e/password ;;
esac
