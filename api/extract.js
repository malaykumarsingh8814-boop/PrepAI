// Vercel Serverless Function — Google Gemini AI
// FREE — 1500 requests/day at no cost!

module.exports = async (req, res) => {
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_API_KEY) {
    return res.status(500).json({ error: 'GEMINI_API_KEY not set in Vercel environment variables.' });
  }

  try {
    const { content, sourceType, pdfBase64 } = req.body;
    const fullContent = content || '';
    const CHUNK_SIZE = 8000;
    const MAX_QUESTIONS = 500;

    const models = [
      'gemini-2.5-flash',
      'gemini-2.0-flash',
      'gemini-2.0-flash-001',
      'gemini-flash-latest',
    ];

    // Split into chunks for large content
    let chunks = [];
    if (pdfBase64) {
      chunks = [{ type: 'pdf', data: pdfBase64 }];
    } else if (fullContent.length <= CHUNK_SIZE) {
      chunks = [{ type: 'text', data: fullContent }];
    } else {
      for (let i = 0; i < fullContent.length; i += CHUNK_SIZE) {
        chunks.push({ type: 'text', data: fullContent.slice(i, i + CHUNK_SIZE) });
      }
    }

    let allQuestions = [];

    for (let chunkIdx = 0; chunkIdx < chunks.length; chunkIdx++) {
      if (allQuestions.length >= MAX_QUESTIONS) break;
      const chunk = chunks[chunkIdx];
      const remaining = MAX_QUESTIONS - allQuestions.length;

      const prompt = `You are an expert MCQ extractor for UPSC exam preparation.
Extract ALL multiple choice questions from the content below.
Extract up to ${Math.min(remaining, 100)} questions from this section.
Return ONLY a valid JSON array. No markdown, no explanation, no extra text.
Format:
[{"question":"question text","opts":["Option A","Option B","Option C","Option D"],"correct":1,"explanation":"one sentence explanation","difficulty":"Medium"}]
Rules:
- correct = 0-based index (0=A, 1=B, 2=C, 3=D)
- If answer not shown, use your knowledge
- Write a short 1-sentence explanation
- difficulty = Easy, Medium, or Hard
- If content is an article, CREATE relevant MCQs from it
- Ensure JSON is complete and valid
Return ONLY the complete JSON array:`;

      let parts;
      if (chunk.type === 'pdf') {
        parts = [
          { inline_data: { mime_type: 'application/pdf', data: chunk.data } },
          { text: prompt }
        ];
      } else {
        parts = [{ text: prompt + '\n\nContent:\n---\n' + chunk.data + '\n---' }];
      }

      let chunkQuestions = null;
      let lastError = '';

      for (const model of models) {
        try {
          const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
          const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                temperature: 0.1,
                maxOutputTokens: 65536,
                responseMimeType: 'application/json',
              }
            })
          });

          const data = await response.json();
          if (!response.ok) {
            lastError = data?.error?.message || 'Unknown error';
            continue;
          }

          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          if (!rawText) { lastError = 'Empty response'; continue; }

          let clean = rawText.trim();
          clean = clean.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
          const startIdx = clean.indexOf('[');
          const endIdx = clean.lastIndexOf(']');
          if (startIdx === -1 || endIdx === -1) { lastError = 'No JSON array'; continue; }
          clean = clean.substring(startIdx, endIdx + 1);

          let arr;
          try {
            arr = JSON.parse(clean);
          } catch {
            const lastComma = clean.lastIndexOf('},');
            if (lastComma > 0) {
              try { arr = JSON.parse(clean.substring(0, lastComma + 1) + ']'); } catch { lastError = 'JSON parse error'; continue; }
            } else { lastError = 'JSON parse error'; continue; }
          }

          if (!Array.isArray(arr) || arr.length === 0) { lastError = 'Empty array'; continue; }

          chunkQuestions = arr.map(q => ({
            question: q.question || '',
            opts: q.opts || q.options || [],
            correct: typeof q.correct === 'number' ? q.correct : 0,
            explanation: q.explanation || 'Review this answer.',
            difficulty: q.difficulty || 'Medium'
          })).filter(q => q.question && q.opts.length >= 2);

          break;
        } catch (e) { lastError = e.message; continue; }
      }

      if (chunkQuestions && chunkQuestions.length > 0) {
        allQuestions = allQuestions.concat(chunkQuestions);
      }
    }

    // Remove duplicates
    const seen = new Set();
    const unique = allQuestions.filter(q => {
      const key = q.question.slice(0, 50).toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, MAX_QUESTIONS);

    if (unique.length === 0) {
      return res.status(422).json({ error: 'Could not extract MCQs. Please try again with different content.' });
    }

    return res.status(200).json({ questions: unique });

  } catch (err) {
    return res.status(500).json({ error: err.message || 'Extraction failed.' });
  }
};
