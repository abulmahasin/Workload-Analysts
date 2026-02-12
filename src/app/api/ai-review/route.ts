import { NextResponse } from 'next/server';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { tasks, period, fte, totalHours, wke } = body;

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "API Key missing." }, { status: 500 });
    }

    const MODEL_ID = "llama-3.1-8b-instant"; 

    // PROMPT YANG LEBIH ANALITIS
    const prompt = `
        Lakukan analisis beban kerja profesional berdasarkan data berikut:
        - Periode: ${period}
        - Skor FTE (Full Time Equivalent): ${fte}
        - Total Jam Kerja Riil: ${totalHours} jam
        - Kapasitas Standar (WKE): ${wke} jam
        - Detail Tugas: ${JSON.stringify(tasks)}

        Instruksi Analisis:
        1. Evaluasi apakah angka FTE ${fte} masuk akal untuk skala ${period}. (FTE > 1.1 = Overload, < 0.7 = Underload, 0.7-1.1 = Ideal).
        2. Identifikasi 1 tugas yang paling mendominasi waktu berdasarkan durasi x frekuensi.
        3. Berikan solusi praktis, padat, dan profesional dalam 3 kalimat:
        - Jika overload, berikan prioritas solusi: 
            1) Delegasi atau automasi tugas, 
            2) Tingkatkan kemampuan/skill karyawan yang ada, 
            3) Baru pertimbangkan menambah orang baru jika tidak memungkinkan optimasi internal.
        - Jika underload, sarankan upskilling atau redistribusi tugas.
        - Jika optimal, konfirmasi workload ideal dan beri tips menjaga efisiensi.

        Format Output: 3 kalimat singkat dalam Bahasa Indonesia yang jelas, profesional, dan actionable.
        `;


    const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey.trim()}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL_ID,
        messages: [
          { 
            role: "system", 
            content: "Anda adalah AI Senior Workload Analyst. Tugas Anda memberikan audit beban kerja yang jujur, tajam, dan solutif berdasarkan prinsip manajemen waktu dan efisiensi SDM." 
          },
          { role: "user", content: prompt }
        ],
        temperature: 0.5, // Menurunkan suhu agar AI lebih fokus pada data/fakta
        max_tokens: 300,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json({ error: data.error?.message || "Model error." }, { status: response.status });
    }

    return NextResponse.json({ review: data.choices[0].message.content });

  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Use POST method" }, { status: 405 });
}