#!/usr/bin/env python3
"""Quick game launcher"""

import subprocess
import sys

if __name__ == "__main__":
    print("Starting Treasure Hunt Game...")
    print("Open browser to: http://localhost:5000")
    
    try:
        subprocess.run([sys.executable, 'app.py'])
    except KeyboardInterrupt:
        print("\nGame stopped.")