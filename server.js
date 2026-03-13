const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');

const app = express();
app.use(cors()); // Cho phép trình duyệt truy cập API từ nguồn khác (CORS)

// Cấu hình kết nối Database DBMS-06
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'DBMS-06',
  password: '123456',
  port: 5432,
});

// Route tổng quát: Lấy dữ liệu GeoJSON cho bất kỳ bảng nào
app.get('/api/layers/:tableName', async (req, res) => {
  const { tableName } = req.params;

  try {
    // Câu lệnh SQL: Chuyển đổi dữ liệu Geometry sang định dạng GeoJSON mà Leaflet hiểu được
    // Lưu ý: Dùng dấu ngoặc kép "${tableName}" để đọc được bảng có dấu gạch ngang (-)
    const query = `
      SELECT jsonb_build_object(
        'type', 'FeatureCollection',
        'features', COALESCE(jsonb_agg(
          jsonb_build_object(
            'type',       'Feature',
            'id',         gid,
            'geometry',   ST_AsGeoJSON(geom)::jsonb,
            'properties', to_jsonb(t.*) - 'geom' -- Lấy tất cả thuộc tính trừ cột hình học
          )
        ), '[]'::jsonb)
      ) AS geojson
      FROM public."${tableName}" AS t;
    `;

    const result = await pool.query(query);
    res.json(result.rows[0].geojson); // Gửi dữ liệu về cho Frontend
  } catch (err) {
    console.error(`❌ Lỗi truy vấn bảng ${tableName}:`, err.message);
    res.status(500).json({ error: "Lỗi Server hoặc không tìm thấy bảng" });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`🚀 Backend chạy tại http://localhost:${PORT}`);
  console.log(`Kiểm tra lớp mới: http://localhost:${PORT}/api/layers/instruction-generated`);
});