#!/usr/bin/env python3
"""Simple launcher for Treasure Hunt Game"""

import subprocess
import sys
import webbrowser
import time

def main():
    print("Starting Treasure Hunt Game...")
    print("Server will run on: http://localhost:5000")
    print("Press Ctrl+C to stop the server")
    print("-" * 40)
    
    try:
        # Start Flask server
        subprocess.run([sys.executable, 'app.py'])
    except KeyboardInterrupt:
        print("\nServer stopped.")

if __name__ == "__main__":
    main()