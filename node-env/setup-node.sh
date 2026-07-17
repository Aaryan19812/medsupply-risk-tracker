#!/bin/bash
set -e
mkdir -p node-env
cd node-env
if [ ! -d "node-v20.15.0-darwin-x64" ]; then
  echo "Downloading Node.js..."
  curl -L -O https://nodejs.org/dist/v20.15.0/node-v20.15.0-darwin-x64.tar.gz
  echo "Extracting Node.js..."
  tar -xzf node-v20.15.0-darwin-x64.tar.gz
  rm node-v20.15.0-darwin-x64.tar.gz
fi
echo "Node.js setup successful!"
