#!/usr/bin/env python3
"""Check if the server is running and CORS is configured correctly"""

import requests
import sys

def check_server():
    base_url = "http://localhost:8000"
    
    print("Checking FastAPI server...")
    print(f"Testing: {base_url}")
    print("-" * 50)
    
    # Test root endpoint
    try:
        response = requests.get(f"{base_url}/")
        print(f"✓ Root endpoint: {response.status_code}")
        print(f"  Response: {response.json()}")
    except Exception as e:
        print(f"✗ Root endpoint failed: {e}")
        return False
    
    # Test health endpoint
    try:
        response = requests.get(f"{base_url}/health")
        print(f"✓ Health endpoint: {response.status_code}")
        print(f"  Response: {response.json()}")
    except Exception as e:
        print(f"✗ Health endpoint failed: {e}")
    
    # Test CORS headers
    try:
        response = requests.options(f"{base_url}/api/todos", headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "POST"
        })
        print(f"✓ OPTIONS request: {response.status_code}")
        cors_headers = {
            k: v for k, v in response.headers.items() 
            if "access-control" in k.lower()
        }
        if cors_headers:
            print(f"  CORS headers found:")
            for k, v in cors_headers.items():
                print(f"    {k}: {v}")
        else:
            print(f"  ⚠ No CORS headers found!")
    except Exception as e:
        print(f"✗ OPTIONS request failed: {e}")
    
    # Test categories endpoint
    try:
        response = requests.get(f"{base_url}/api/categories")
        print(f"✓ Categories endpoint: {response.status_code}")
        print(f"  Found {len(response.json())} categories")
    except Exception as e:
        print(f"✗ Categories endpoint failed: {e}")
    
    print("-" * 50)
    print("Server check complete!")
    return True

if __name__ == "__main__":
    try:
        import requests
    except ImportError:
        print("Installing requests library...")
        import subprocess
        subprocess.check_call([sys.executable, "-m", "pip", "install", "requests"])
        import requests
    
    check_server()
