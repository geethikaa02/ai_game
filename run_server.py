import subprocess
import sys
import os
import time
import webbrowser
from threading import Thread

def install_requirements():
    """Installs dependencies from requirements.txt."""
    print("⏳ Checking and installing dependencies...")
    try:
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-r', 'requirements.txt'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print("✅ Dependencies are up to date.")
    except subprocess.CalledProcessError:
        print("❌ Failed to install dependencies.")
        sys.exit(1)

def open_browser():
    """Waits a couple of seconds then opens the web browser."""
    time.sleep(2)
    print("🌐 Opening game in your browser...")
    webbrowser.open("http://127.0.0.1:5000")

if __name__ == "__main__":
    print("🏴‍☠️ Starting The Oracle's Hunt...")
    
    install_requirements()
    
    # Start a thread to open the browser after a short delay
    browser_thread = Thread(target=open_browser)
    browser_thread.start()
    
    print("🔥 Starting server at http://127.0.0.1:5000")
    print("   Press CTRL+C to stop the server.")
    
    # Run the Flask app directly. This will be the only server.
    # We use subprocess to ensure it reloads properly when you save code.
    subprocess.run([sys.executable, 'app.py'])