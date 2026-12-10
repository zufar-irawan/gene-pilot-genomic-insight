import AnalysesList from '@/components/AnalysesList';

export default function AnalysesPage() {
    return (
        <>
            <h1 style={{ fontSize: 24, margin: '0 0 4px' }}>My Analyses</h1>
            <p className="sub">Filter dan buka kembali hasil pipeline yang tersimpan. Literatur akan diminta ulang saat analisis dibuka.</p>
            <AnalysesList />
        </>
    );
}