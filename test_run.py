#!/usr/bin/env python3
"""Test if Flask is working"""

from app import app

if __name__ == "__main__":
    print("Testing Flask server...")
    print("Game URL: http://localhost:5000")
    print("Press CTRL+C to stop")
    app.run(host='localhost', port=5000, debug=False)