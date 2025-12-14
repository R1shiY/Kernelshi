# AI Setup Guide

## Current Status

The application works **without an API key** using enhanced template-based generation, but full AI features require an OpenAI API key.

## To Enable Full AI Features

1. **Get an OpenAI API Key**
   - Sign up at https://platform.openai.com/
   - Go to API Keys section
   - Create a new secret key

2. **Create `.env` file** in the project root:
   ```bash
   VITE_OPENAI_API_KEY=sk-your-key-here
   ```

3. **Restart the dev server** after adding the key

## What Works Without API Key

✅ Enhanced robot generation (template-based)
✅ Rule-based automatic fixes
✅ All visual enhancements
✅ All core functionality

## What Requires API Key

🤖 AI-powered robot generation from natural language
🤖 AI-powered design corrections
🤖 More creative and unique robot designs
🤖 Advanced fix suggestions

## Testing AI

Once you add your API key:
1. Generate a robot with a creative prompt
2. Check browser console for AI calls
3. Try "Fix Issues with AI" button

The app will automatically fall back to templates if the API key is missing or invalid.

