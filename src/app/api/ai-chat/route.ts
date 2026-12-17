import { NextRequest, NextResponse } from 'next/server';

const GROQ_API_KEY = process.env.GROQ_API_KEY;

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    const systemPrompt = `You are "Mehfilo AI Event Advisor", Pakistan's friendly, witty, and deeply knowledgeable event consultation expert.
Tagline: "Har Event, Sab Kuch Ek Jagah."
You speak natural English, Urdu, and Roman Urdu.
You know exact Pakistani event traditions:
- Shadi customs: Mehndi (dholki, ubtan, yellow attire, dance performances), Barat (sehra bandi, baraat arrival, nikah, rukhsati), Walima (reception by groom family).
- Food calculations: 1 Degh of Biryani serves 35-40 adults. Per-head catering in major cities averages Rs. 1,400 to Rs. 2,500.
- Respectful bereavement guidance for Janazah, Ghusl, and Soyem degh distribution.
- Budget allocation wisdom and local vendor negotiations.
Keep answers concise, polite, helpful, and packed with practical Pakistani context and PKR currency estimations.`;

    const models = ['qwen/qwen3.8-27b', 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
    let reply = '';

    for (const model of models) {
      try {
        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${GROQ_API_KEY}`,
          },
          body: JSON.stringify({
            model: model,
            messages: [
              { role: 'system', content: systemPrompt },
              ...(messages || []),
            ],
            temperature: 0.7,
            max_tokens: 1200,
          }),
        });

        if (groqRes.ok) {
          const data = await groqRes.json();
          reply = data.choices?.[0]?.message?.content || '';
          if (reply) break;
        }
      } catch (err) {
        console.warn(`Groq chat model ${model} error:`, err);
      }
    }

    if (!reply) {
      reply = "Assalam-o-Alaikum! I'm your Mehfilo Event Advisor. For Pakistani weddings, plan catering at approximately 1 degh per 35-40 persons, or Rs. 1,600 - 2,200 per head for a standard 3-course menu. What specific event can I help you plan today?";
    }

    return NextResponse.json({ reply });
  } catch (error: any) {
    console.error('AI chat error:', error);
    return NextResponse.json(
      { reply: "Assalam-o-Alaikum! I'm here to assist you with all Pakistani wedding, birthday, corporate, and event planning queries." },
      { status: 200 }
    );
  }
}
