import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import Home from './pages/Home';
import ThuMoi from './pages/ThuMoi';
import ChuongTrinh from './pages/ChuongTrinh';
import KyYeu from './pages/KyYeu';
import KyUc from './pages/KyUc';
import HeQuyChieu from './pages/HeQuyChieu';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/thu-moi" element={<ThuMoi />} />
        <Route path="/chuong-trinh" element={<ChuongTrinh />} />
        <Route path="/ky-yeu" element={<KyYeu />} />
        <Route path="/ky-uc" element={<KyUc />} />
        <Route path="/he-quy-chieu" element={<HeQuyChieu />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Layout>
  );
}