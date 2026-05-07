import { notFound } from 'next/navigation';

interface MunicipioPageProps {
  params: Promise<{
    codigoIbge: string;
  }>;
}

/**
 * Página de Dashboard do Município
 * 
 * Esta página será implementada em uma tarefa futura.
 * Por enquanto, apenas valida o código IBGE e exibe uma mensagem.
 */
export default async function MunicipioPage({ params }: MunicipioPageProps) {
  const { codigoIbge } = await params;

  // Valida formato do código IBGE (7 dígitos numéricos)
  if (!/^\d{7}$/.test(codigoIbge)) {
    notFound();
  }

  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <h1>Dashboard do Município</h1>
      <p>Código IBGE: {codigoIbge}</p>
      <p style={{ color: '#666', marginTop: '20px' }}>
        Esta página será implementada em breve com os indicadores do município.
      </p>
    </div>
  );
}
