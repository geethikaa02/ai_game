import requests
import json
import os
from typing import Optional

# Import the full WORD_DATA for the base OracleAI's static clues
from game_logic import WORD_DATA

class OracleAI:
    """
    AI-powered Oracle for generating mystical hints.
    This base class uses predefined progressive clues from WORD_DATA.
    """
    
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv('AI_API_KEY')
        self.base_url = "https://api.example.com/v1" 
    
    def generate_mystical_hint(self, riddle: str, answer: str, hint_level: int) -> str:
        """
        Generate a mystical hint based on hint_level using predefined clues.
        
        Args:
            riddle: The original riddle text (not used in this base method, but required for interface).
            answer: The correct answer to the riddle (uppercase).
            hint_level: The current level of hint requested (0 for first, 1 for second, etc.).
            
        Returns:
            A predefined progressive hint.
        """
        for data in WORD_DATA:
            if data["answer"].upper() == answer.upper():
                clues = data["clues"]
                # Return the clue at the current hint_level, or the last one if level is too high
                return clues[min(hint_level, len(clues) - 1)]
        
        # Fallback if the answer somehow isn't found in WORD_DATA
        return f"The ancient spirits murmur... the answer might start with '{answer[0]}'."


class GeminiOracle(OracleAI):
    """Example integration with Google Gemini API for dynamic clue generation."""
    
    def __init__(self, api_key: str):
        super().__init__(api_key)
        self.base_url = "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent"
    
    def generate_mystical_hint(self, riddle: str, answer: str, hint_level: int) -> str:
        if hint_level == 0:
            prompt_instruction = "Provide a short, one-sentence abstract or symbolic mystical clue."
        elif hint_level == 1:
            prompt_instruction = "Provide a short, one-sentence descriptive but indirect mystical clue."
        else: # hint_level >= 2
            prompt_instruction = "Provide a short, one-sentence very direct clue, hinting at the first letter or a strong characteristic."

        prompt = f"""
        You are a mystical Oracle in a word search game. Provide a clue for a riddle.
        DO NOT reveal the final answer: "{answer}".
        
        The riddle is: "{riddle}"
        
        Your task is to: {prompt_instruction}
        """
        
        headers = {"Content-Type": "application/json"}
        params = {"key": self.api_key}
        data = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "maxOutputTokens": 100,
                "temperature": 0.8 + (hint_level * 0.05),
            }
        }

        try:
            response = requests.post(self.base_url, headers=headers, params=params, json=data, timeout=10)
            response.raise_for_status()
            response_json = response.json()
            
            if 'candidates' in response_json and response_json['candidates']:
                return response_json['candidates'][0]['content']['parts'][0]['text'].strip()
            
            raise Exception("No text content found in Gemini API response.")
                
        except Exception as e:
            print(f"Gemini API error: {e}. Falling back to predefined clues.")
            # Important: Fallback to the base class method if live AI fails
            return super().generate_mystical_hint(riddle, answer, hint_level)


class OpenAIOracle(OracleAI):
    """Example integration with OpenAI API for dynamic clue generation."""
    
    def __init__(self, api_key: str):
        super().__init__(api_key)
        self.base_url = "https://api.openai.com/v1/chat/completions"
    
    def generate_mystical_hint(self, riddle: str, answer: str, hint_level: int) -> str:
        if hint_level == 0:
            prompt_instruction = "Provide a short, one-sentence abstract or symbolic mystical clue."
        elif hint_level == 1:
            prompt_instruction = "Provide a short, one-sentence descriptive but indirect mystical clue."
        else: # hint_level >= 2
            prompt_instruction = "Provide a short, one-sentence very direct clue, hinting at the first letter or a strong characteristic."

        prompt = f"""
        Riddle: "{riddle}"
        Answer to hide: "{answer}"
        Task: {prompt_instruction}
        """
        
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        data = {
            "model": "gpt-3.5-turbo",
            "messages": [
                {"role": "system", "content": "You are a mystical Oracle for a word game. You give short, one-sentence clues and never reveal the answer."},
                {"role": "user", "content": prompt}
            ],
            "max_tokens": 100,
            "temperature": 0.8 + (hint_level * 0.05)
        }

        try:
            response = requests.post(self.base_url, headers=headers, json=data, timeout=10)
            response.raise_for_status()
            response_json = response.json()
            
            if 'choices' in response_json and response_json['choices']:
                return response_json['choices'][0]['message']['content'].strip()
            
            raise Exception("No content found in OpenAI API response.")
                
        except Exception as e:
            print(f"OpenAI API error: {e}. Falling back to predefined clues.")
            # Important: Fallback to the base class method if live AI fails
            return super().generate_mystical_hint(riddle, answer, hint_level)