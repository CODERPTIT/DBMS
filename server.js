const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors());

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'DBMS-06',
  password: '123456',
  port: 5432,
});

// Route động: Lấy dữ liệu cho bất kỳ bảng nào (road, building, garbadge, bounds)
app.get('/api/layers/:tableName', async (req, res) => {
  const { tableName } = req.params;

  try {
    // Câu lệnh SQL tổng quát lấy tất cả thuộc tính và hình học
    const query = `
      SELECT jsonb_build_object(
        'type', 'FeatureCollection',
        'features', jsonb_agg(
          jsonb_build_object(
            'type',       'Feature',
            'id',         gid,
            'geometry',   ST_AsGeoJSON(geom)::jsonb,
            'properties', to_jsonb(t.*) - 'geom' -- Lấy tất cả các cột trừ cột geom
          )
        )
      ) AS geojson
      FROM public."${tableName}" AS t; 
    `;
    // Lưu ý: "${tableName}" có dấu ngoặc kép để tránh lỗi nếu tên bảng có chữ hoa hoặc ký tự đặc biệt

    const result = await pool.query(query);

    if (!result.rows[0] || !result.rows[0].geojson) {
      return res.json({ type: "FeatureCollection", features: [] });
    }

    res.json(result.rows[0].geojson);
  } catch (err) {
    console.error(`Lỗi lấy dữ liệu bảng ${tableName}:`, err.message);
    res.status(500).json({ error: `Không tìm thấy hoặc lỗi bảng: ${tableName}` });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend tổng quát chạy tại http://localhost:${PORT}`);
  console.log(`Sẵn sàng thử nghiệm: http://localhost:${PORT}/api/layers/road`);
});