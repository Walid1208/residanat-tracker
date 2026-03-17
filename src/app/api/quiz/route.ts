import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { courseName, apiKey, provider } = await req.json();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    if (!courseName) {
      return NextResponse.json(
        { error: 'Course name is required' },
        { status: 400 }
      );
    }

    const prompt = `Tu es un professeur de médecine spécialisé dans la préparation au concours de résidanat en Algérie/Maroc.

Génère exactement 5 QCM (questions à choix multiples) sur le sujet suivant: "${courseName}"

Chaque question doit:
- Être un cas clinique ou une question de connaissance pertinente pour le résidanat
- Avoir exactement 5 propositions (A, B, C, D, E)
- Avoir entre 1 et 3 bonnes réponses
- Être en français

Réponds UNIQUEMENT avec un JSON valide (pas de texte avant ou après), dans ce format exact:
[
  {
    "question": "La question ici",
    "options": ["A. option", "B. option", "C. option", "D. option", "E. option"],
    "correctAnswers": [0, 2],
    "explanation": "Explication courte de la réponse"
  }
]

Les indices dans correctAnswers sont 0-indexed (A=0, B=1, C=2, D=3, E=4).`;

    let questions;

    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
        }),
      });

      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json(
          { error: `OpenAI API error: ${res.status}` },
          { status: res.status }
        );
      }

      const data = await res.json();
      const content = data.choices[0].message.content;
      questions = JSON.parse(extractJson(content));
    } else {
      // Anthropic
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 2048,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json(
          { error: `Anthropic API error: ${res.status}` },
          { status: res.status }
        );
      }

      const data = await res.json();
      const content = data.content[0].text;
      questions = JSON.parse(extractJson(content));
    }

    return NextResponse.json({ questions });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to generate quiz' },
      { status: 500 }
    );
  }
}

function extractJson(text: string): string {
  // Try to find JSON array in the text
  const match = text.match(/\[[\s\S]*\]/);
  if (match) return match[0];
  return text;
}
