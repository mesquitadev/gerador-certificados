import { useState, useRef, useCallback } from 'react';
import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import './App.css';

const DEFAULT_COURSE = 'INFORMÁTICA AVANÇADA';
const DEFAULT_PERIOD = '08 de dezembro a 19 de janeiro de 2026';
const DEFAULT_LOCATION = 'Paço do Lumiar Maranhão';
const DEFAULT_WORKLOAD = '80';

function Certificate({ data, forwardRef }) {
  return (
    <div
      ref={forwardRef}
      style={{
        width: 1122,
        height: 793,
        position: 'relative',
        background: 'url(/template.png) center/cover no-repeat',
        fontFamily: "'Segoe UI', Arial, sans-serif",
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 380,
          left: 80,
          right: 80,
          textAlign: 'justify',
          fontSize: 16.5,
          lineHeight: 1.65,
          color: '#333',
        }}
      >
        <p>
          Certifico que{' '}
          <strong style={{ textTransform: 'uppercase' }}>{data.nome}</strong>{' '}
          concluiu o curso de{' '}
          <strong style={{ textTransform: 'uppercase' }}>{data.curso}</strong>{' '}
          realizado no período de <strong>{data.periodo}</strong> em{' '}
          {data.local}, do{' '}
          <strong>PROGRAMA MAIS QUALIFICAÇÃO PARA O TRABALHO</strong> com carga
          horária de <strong>{data.cargaHoraria} horas</strong> promovido pelo{' '}
          <strong>
            GOVERNO DO ESTADO-MA/SECRETARIA DE ESTADO DO TRABALHO E DA ECONOMIA
            SOLIDÁRIA.
          </strong>
        </p>
      </div>
    </div>
  );
}

function downloadModelo() {
  const data = [
    {
      Nome: 'ROSILENE DOS SANTOS PEREIRA',
      Curso: 'INFORMÁTICA AVANÇADA',
      Periodo: '08 de dezembro a 19 de janeiro de 2026',
      Local: 'Paço do Lumiar Maranhão',
      CargaHoraria: '80',
    },
    {
      Nome: 'JOÃO DA SILVA',
      Curso: 'INFORMÁTICA AVANÇADA',
      Periodo: '08 de dezembro a 19 de janeiro de 2026',
      Local: 'Paço do Lumiar Maranhão',
      CargaHoraria: '80',
    },
    {
      Nome: 'MARIA OLIVEIRA',
      Curso: 'INFORMÁTICA AVANÇADA',
      Periodo: '08 de dezembro a 19 de janeiro de 2026',
      Local: 'Paço do Lumiar Maranhão',
      CargaHoraria: '80',
    },
  ];

  const ws = XLSX.utils.json_to_sheet(data);
  ws['!cols'] = [
    { wch: 35 },
    { wch: 25 },
    { wch: 45 },
    { wch: 30 },
    { wch: 15 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Alunos');
  const buf = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  saveAs(
    new Blob([buf], { type: 'application/octet-stream' }),
    'modelo-certificados.xlsx'
  );
}

function App() {
  const [students, setStudents] = useState([]);
  const [manualNames, setManualNames] = useState('');
  const [curso, setCurso] = useState(DEFAULT_COURSE);
  const [periodo, setPeriodo] = useState(DEFAULT_PERIOD);
  const [local, setLocal] = useState(DEFAULT_LOCATION);
  const [cargaHoraria, setCargaHoraria] = useState(DEFAULT_WORKLOAD);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [inputMode, setInputMode] = useState('manual');
  const certRef = useRef(null);
  const [renderData, setRenderData] = useState(null);
  const fileInputRef = useRef(null);

  const allStudents =
    inputMode === 'excel'
      ? students
      : manualNames
          .split('\n')
          .map((n) => n.trim())
          .filter(Boolean)
          .map((nome) => ({ nome, curso, periodo, local, cargaHoraria }));

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const wb = XLSX.read(evt.target.result, { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = XLSX.utils.sheet_to_json(ws);

      const parsed = rows.map((row) => ({
        nome: row.Nome || row.nome || '',
        curso: row.Curso || row.curso || curso,
        periodo: row.Periodo || row.periodo || row['Período'] || periodo,
        local: row.Local || row.local || local,
        cargaHoraria: String(
          row.CargaHoraria ||
            row.cargaHoraria ||
            row['Carga Horária'] ||
            row['Carga Horaria'] ||
            cargaHoraria
        ),
      }));

      setStudents(parsed.filter((s) => s.nome));
      setInputMode('excel');
    };
    reader.readAsArrayBuffer(file);
  };

  const handleGenerate = useCallback(
    async (type) => {
      if (allStudents.length === 0) return;
      setGenerating(true);

      const pdf =
        type === 'pdf'
          ? new jsPDF({
              orientation: 'landscape',
              unit: 'px',
              format: [1122, 793],
            })
          : null;

      for (let i = 0; i < allStudents.length; i++) {
        setRenderData(allStudents[i]);
        setProgress({ current: i + 1, total: allStudents.length });
        await new Promise((r) => setTimeout(r, 300));

        const canvas = await html2canvas(certRef.current, {
          scale: 2,
          useCORS: true,
          allowTaint: true,
          backgroundColor: null,
        });

        if (type === 'pdf') {
          const imgData = canvas.toDataURL('image/jpeg', 0.95);
          if (i > 0) pdf.addPage([1122, 793], 'landscape');
          pdf.addImage(imgData, 'JPEG', 0, 0, 1122, 793);
        } else {
          const link = document.createElement('a');
          link.download = `certificado-${allStudents[i].nome.toLowerCase().replace(/\s+/g, '-')}.png`;
          link.href = canvas.toDataURL('image/png');
          link.click();
          await new Promise((r) => setTimeout(r, 100));
        }
      }

      if (type === 'pdf') {
        pdf.save(
          `certificados-${curso.toLowerCase().replace(/\s+/g, '-')}.pdf`
        );
      }

      setGenerating(false);
      setRenderData(null);
    },
    [allStudents, curso]
  );

  return (
    <div className="app">
      {/* Off-screen certificate for rendering */}
      <div
        style={{
          position: 'fixed',
          left: '-9999px',
          top: 0,
          zIndex: -1,
          opacity: 0,
          pointerEvents: 'none',
        }}
      >
        <Certificate
          data={
            renderData || {
              nome: '',
              curso: '',
              periodo: '',
              local: '',
              cargaHoraria: '',
            }
          }
          forwardRef={certRef}
        />
      </div>

      <header className="app-header">
        <div className="header-content">
          <div className="header-icon">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="2" y="3" width="20" height="14" rx="2" />
              <path d="M8 21h8" />
              <path d="M12 17v4" />
              <path d="M7 8h2" />
              <path d="M7 11h4" />
              <circle cx="16" cy="10" r="2" />
            </svg>
          </div>
          <div>
            <h1>Gerador de Certificados</h1>
            <p>Programa Mais Qualificação para o Trabalho</p>
          </div>
        </div>
      </header>

      <div className="app-content">
        {/* Importar Planilha */}
        <div className="card card-highlight">
          <div className="card-header">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="8" y1="13" x2="16" y2="13" />
              <line x1="8" y1="17" x2="16" y2="17" />
            </svg>
            <h2>Importar Planilha Excel</h2>
          </div>
          <p className="card-desc">
            Importe um arquivo <strong>.xlsx</strong> com as colunas: Nome, Curso, Periodo, Local, CargaHoraria.
          </p>
          <div className="import-actions">
            <button className="btn btn-outline btn-sm" onClick={downloadModelo}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" y1="15" x2="12" y2="3" />
              </svg>
              Baixar Modelo
            </button>
            <button className="btn btn-green btn-sm" onClick={() => fileInputRef.current?.click()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Importar Excel
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls"
              onChange={handleFileUpload}
              hidden
            />
          </div>
          {inputMode === 'excel' && students.length > 0 && (
            <div className="import-badge">
              {students.length} aluno{students.length !== 1 ? 's' : ''} importado{students.length !== 1 ? 's' : ''}
              <button
                className="btn-clear"
                onClick={() => {
                  setStudents([]);
                  setInputMode('manual');
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
              >
                Limpar
              </button>
            </div>
          )}
        </div>

        <div className="columns">
          {/* Left: Formulario */}
          <div className="col-left">
            {inputMode === 'manual' && (
              <>
                <div className="card">
                  <div className="card-header">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                    </svg>
                    <h2>Dados do Curso</h2>
                  </div>
                  <div className="form-grid">
                    <label>
                      <span>Curso</span>
                      <input type="text" value={curso} onChange={(e) => setCurso(e.target.value)} />
                    </label>
                    <label>
                      <span>Período</span>
                      <input type="text" value={periodo} onChange={(e) => setPeriodo(e.target.value)} />
                    </label>
                    <label>
                      <span>Local</span>
                      <input type="text" value={local} onChange={(e) => setLocal(e.target.value)} />
                    </label>
                    <label>
                      <span>Carga Horária</span>
                      <input type="text" value={cargaHoraria} onChange={(e) => setCargaHoraria(e.target.value)} />
                    </label>
                  </div>
                </div>

                <div className="card">
                  <div className="card-header">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <line x1="19" y1="8" x2="19" y2="14" />
                      <line x1="22" y1="11" x2="16" y2="11" />
                    </svg>
                    <h2>Lista de Alunos</h2>
                  </div>
                  <p className="hint">Um nome por linha</p>
                  <textarea
                    rows={8}
                    placeholder={'ROSILENE DOS SANTOS PEREIRA\nJOÃO DA SILVA\nMARIA OLIVEIRA'}
                    value={manualNames}
                    onChange={(e) => setManualNames(e.target.value)}
                  />
                  <div className="name-count">
                    {allStudents.length} aluno{allStudents.length !== 1 ? 's' : ''}
                  </div>
                </div>
              </>
            )}

            {inputMode === 'excel' && students.length > 0 && (
              <div className="card">
                <div className="card-header">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <h2>Alunos Importados ({students.length})</h2>
                </div>
                <div className="student-table-wrap">
                  <table className="student-table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Nome</th>
                        <th>Curso</th>
                        <th>Período</th>
                        <th>Local</th>
                        <th>CH</th>
                      </tr>
                    </thead>
                    <tbody>
                      {students.map((s, i) => (
                        <tr key={i}>
                          <td className="cell-num">{i + 1}</td>
                          <td className="cell-name">{s.nome}</td>
                          <td>{s.curso}</td>
                          <td>{s.periodo}</td>
                          <td>{s.local}</td>
                          <td className="cell-num">{s.cargaHoraria}h</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Right: Gerar */}
          <div className="col-right">
            <div className="card card-generate">
              <div className="card-header">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="6 9 6 2 18 2 18 9" />
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                  <rect x="6" y="14" width="12" height="8" />
                </svg>
                <h2>Gerar Certificados</h2>
              </div>

              <div className="generate-summary">
                <div className="summary-item">
                  <span className="summary-label">Total de alunos</span>
                  <span className="summary-value">{allStudents.length}</span>
                </div>
                <div className="summary-item">
                  <span className="summary-label">Formato</span>
                  <span className="summary-value">PDF ou PNG</span>
                </div>
              </div>

              {generating && (
                <div className="progress-bar-wrap">
                  <div className="progress-info">
                    <span>Gerando: {renderData?.nome}</span>
                    <span>{progress.current}/{progress.total}</span>
                  </div>
                  <div className="progress-bar">
                    <div
                      className="progress-fill"
                      style={{ width: `${(progress.current / progress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="generate-actions">
                <button
                  className="btn btn-primary"
                  onClick={() => handleGenerate('pdf')}
                  disabled={generating || allStudents.length === 0}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  {generating ? 'Gerando...' : 'Gerar PDF Unificado'}
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => handleGenerate('images')}
                  disabled={generating || allStudents.length === 0}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <circle cx="8.5" cy="8.5" r="1.5" />
                    <polyline points="21 15 16 10 5 21" />
                  </svg>
                  {generating ? 'Gerando...' : 'Gerar PNGs Individuais'}
                </button>
              </div>
            </div>

            {!generating && allStudents.length === 0 && (
              <div className="card empty-state">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#d1d5db" strokeWidth="1.5">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <line x1="19" y1="8" x2="19" y2="14" />
                  <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
                <p>Adicione alunos manualmente ou importe uma planilha Excel para gerar os certificados.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
