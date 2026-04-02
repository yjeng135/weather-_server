const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const axios = require('axios');
const https = require('https'); // 보안 인증서 문제 해결을 위해 필요

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// SSL 인증서 무시 설정 (self-signed certificate 에러 방지)
const agent = new https.Agent({  
  rejectUnauthorized: false
});

app.post('/api/recommendation', async (req, res) => {
  try {
    const { weatherData } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey || apiKey.includes("여기에")) {
      return res.status(500).json({ error: 'API 키를 확인해주세요.' });
    }

    // 모델 경로를 v1 버전으로 변경하여 404 에러 방지
    const url = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

    const prompt = `현재 날씨는 ${weatherData.condition}이고 온도는 ${weatherData.temp}도, 체감 온도는 ${weatherData.feelsLike}도입니다. 이 날씨에 어울리는 옷차림을 한국어로 2문장 내외로 아주 친근하게 추천해줘. 특수문자나 마크다운 없이 텍스트만 보내줘.`;

    const response = await axios.post(url, {
      contents: [{ 
        parts: [{ text: prompt }] 
      }]
    }, {
      httpsAgent: agent // 위에서 만든 인증서 무시 에이전트 적용
    });

    const recommendation = response.data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "추천 정보를 가져올 수 없습니다.";
    
    console.log("--- 요청 성공 ---");
    console.log("결과:", recommendation);
    
    res.json({ recommendation });

  } catch (error) {
    console.error('--- 에러 발생 ---');
    if (error.response) {
      // 구글 API에서 보낸 상세 에러 로그
      console.error('API 응답 에러:', JSON.stringify(error.response.data, null, 2));
      res.status(error.response.status).json({ error: error.response.data.error?.message || 'API 오류' });
    } else {
      // 네트워크나 코드 로직 에러
      console.error('서버 내부 에러:', error.message);
      res.status(500).json({ error: error.message });
    }
  }
});

app.listen(PORT, () => {
  console.log(`서버가 http://localhost:${PORT} 에서 실행 중입니다.`);
});