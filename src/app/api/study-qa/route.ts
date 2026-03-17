import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    const { courseName, questions, apiKey, provider, previousContext } =
      await req.json();

    if (!apiKey) {
      return NextResponse.json(
        { error: 'API key is required' },
        { status: 400 }
      );
    }

    if (!courseName || !questions || questions.length === 0) {
      return NextResponse.json(
        { error: 'Course name and questions are required' },
        { status: 400 }
      );
    }

    const questionList = questions
      .map((q: string, i: number) => `${i + 1}. ${q}`)
      .join('\n');

    let prompt = `Tu es un professeur de médecine expert, spécialisé dans la préparation au concours de résidanat (Algérie/Maroc).

L'étudiant étudie le cours: "${courseName}"

Il a les questions suivantes après avoir lu le cours:

${questionList}

Réponds à chaque question de manière détaillée et pédagogique:
- Utilise un langage médical précis
- Donne des explications claires avec des exemples cliniques quand c'est pertinent
- Mentionne les points importants pour le résidanat (pièges classiques, points clés à retenir)
- Structure ta réponse avec des numéros correspondant aux questions
- Réponds en français`;

    if (previousContext) {
      prompt = `Tu es un professeur de médecine expert, spécialisé dans la préparation au concours de résidanat (Algérie/Maroc).

L'étudiant étudie le cours: "${courseName}"

Voici le contexte précédent de votre conversation:
${previousContext}

L'étudiant a des questions supplémentaires:

${questionList}

Réponds à chaque question de manière détaillée et pédagogique, en tenant compte du contexte précédent.
- Utilise un langage médical précis
- Donne des explications claires avec des exemples cliniques
- Mentionne les points importants pour le résidanat
- Réponds en français`;
    }

    let answer: string;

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
          max_tokens: 4096,
        }),
      });

      if (!res.ok) {
        return NextResponse.json(
          { error: `OpenAI API error: ${res.status}` },
          { status: res.status }
        );
      }

      const data = await res.json();
      answer = data.choices[0].message.content;
    } else {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: 'claude-haiku-4-5-20251001',
          max_tokens: 4096,
          messages: [{ role: 'user', content: prompt }],
        }),
      });

      if (!res.ok) {
        return NextResponse.json(
          { error: `Anthropic API error: ${res.status}` },
          { status: res.status }
        );
      }

      const data = await res.json();
      answer = data.content[0].text;
    }

    return NextResponse.json({ answer });
  } catch {
    return NextResponse.json(
      { error: 'Failed to generate answers' },
      { status: 500 }
    );
  }
}
