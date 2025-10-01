#!/usr/bin/env python3
"""Enhanced game launcher with mystical presentation"""

import subprocess
import sys
import time
import webbrowser
from threading import Thread

def mystical_print(text, delay=0.03):
    """Print text with mystical typing effect"""
    for char in text:
        print(char, end='', flush=True)
        time.sleep(delay)
    print()

def install_requirements():
    """Install dependencies silently"""
    try:
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-r', 'requirements.txt'], 
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        return True
    except subprocess.CalledProcessError:
        return False

def open_browser():
    """Open browser after delay"""
    time.sleep(3)
    webbrowser.open("http://localhost:5000")

def main():
    print("\n" + "="*60)
    mystical_print("🔮 THE ORACLE'S MYSTICAL TREASURE HUNT 🔮")
    print("="*60)
    
    mystical_print("⚡ Awakening ancient powers...")
    if not install_requirements():
        mystical_print("❌ Failed to gather mystical components!")
        return
    
    mystical_print("✨ Dependencies blessed by the Oracle")
    mystical_print("🌟 Opening portal to the mystical realm...")
    mystical_print("🎮 Game will launch at: http://localhost:5000")
    mystical_print("🛑 Press CTRL+C to close the portal")
    
    # Start browser thread
    browser_thread = Thread(target=open_browser)
    browser_thread.daemon = True
    browser_thread.start()
    
    print("\n" + "="*60)
    mystical_print("🔥 THE ADVENTURE BEGINS NOW! 🔥")
    print("="*60 + "\n")
    
    try:
        subprocess.run([sys.executable, 'app.py'])
    except KeyboardInterrupt:
        mystical_print("\n🌙 The Oracle's portal closes... Until next time, brave seeker!")

if __name__ == "__main__":
    main()