import { GoogleGenerativeAI } from "@google/generative-ai";

// Mengambil Key dari .env (Pastikan nama variabelnya EXPO_PUBLIC_GEMINI_API_KEY)
const API_KEY = process.env.EXPO_PUBLIC_GEMINI_API_KEY;

// Validasi sederhana biar gak bingung kalau error
if (!API_KEY) {
  console.error("CRITICAL ERROR: API Key belum dipasang di .env!");
}

const genAI = new GoogleGenerativeAI(API_KEY);

/**
 * Analyzes waste image using Gemini Flash (Cepat & Hemat Kuota)
 * @param {string} base64Image - Raw Base64 string
 * @returns {Promise<Object>} - { type, danger_level, description }
 */
export const analyzeWaste = async (base64Image) => {
  try {
    // Gunakan model Flash karena lebih cepat untuk respons real-time
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
      Kamu adalah ahli lingkungan. Analisis gambar sampah ini.
      Kembalikan HANYA format JSON valid (tanpa markdown \`\`\`json) dengan field berikut:
      - type: (String) Contoh: "Plastik", "Organik", "Logam", "Kaca", "Elektronik", "B3", "Residu".
      - danger_level: (String) Pilih satu: "Low", "Medium", "High".
      - description: (String) Deskripsi singkat kondisi sampah dalam Bahasa Indonesia (maksimal 10 kata).
      
      Jika gambar tidak jelas atau bukan sampah, isi type dengan "Unknown" dan description "Objek tidak dikenali".
    `;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          mimeType: "image/jpeg",
          data: base64Image
        }
      }
    ]);

    const response = await result.response;
    const text = response.text();
    
    console.log("Raw AI Response:", text); // Debugging: Cek apa kata AI di terminal

    // Bersihkan Markdown jikalau AI tetap bandel kasih ```json
    const jsonStr = text.replace(/```json/g, "").replace(/```/g, "").trim();
    
    return JSON.parse(jsonStr);

  } catch (error) {
    console.error("Gemini Error:", error);
    // Return format default biar aplikasi gak crash
    return {
      type: "Unknown",
      danger_level: "Low",
      description: "Gagal terhubung ke AI (Cek Koneksi/Quota)",
    };
  }
};