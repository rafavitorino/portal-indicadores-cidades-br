# Portal de Transparência Municipal - Frontend

Frontend do Portal de Transparência Municipal construído com Next.js, TypeScript e React Query.

## Tecnologias

- **Next.js 16** - Framework React com App Router
- **TypeScript** - Tipagem estática
- **React Query (@tanstack/react-query)** - Gerenciamento de estado assíncrono e cache
- **Recharts** - Biblioteca de gráficos para visualização de séries históricas
- **Axios** - Cliente HTTP para comunicação com a API

## Estrutura do Projeto

```
frontend/
├── app/                          # App Router do Next.js
│   ├── layout.tsx               # Layout raiz com QueryProvider
│   └── page.tsx                 # Página inicial
├── components/
│   └── providers/
│       └── QueryProvider.tsx    # Provider do React Query
├── lib/
│   ├── api-client.ts           # Cliente de API com funções tipadas
│   └── query-client.ts         # Configuração do React Query
└── types/
    └── api.ts                  # Tipos TypeScript dos contratos da API
```

## Configuração do React Query

O React Query está configurado com:
- **staleTime**: 1 hora - dados são considerados frescos por 1 hora
- **gcTime**: 24 horas - dados são mantidos em cache por 24 horas
- **refetchOnWindowFocus**: false - não recarrega ao focar a janela
- **retry**: 1 - tenta novamente apenas uma vez em caso de erro

## Cliente de API

Todas as requisições são feitas para o prefixo `/api/v1/` através do cliente axios configurado.

### Funções disponíveis:

- `buscarMunicipios(query: string)` - Busca municípios por nome
- `buscarIndicadoresMunicipio(codigoIbge: string)` - Busca indicadores de um município
- `verificarHealth()` - Verifica o status da API

## Scripts

```bash
# Desenvolvimento
npm run dev

# Build de produção
npm run build

# Iniciar servidor de produção
npm start

# Linting
npm run lint
```

## Próximos Passos

- [ ] Implementar componente de Autocomplete
- [ ] Implementar página de Dashboard
- [ ] Implementar componentes de visualização (gráficos)
- [ ] Adicionar testes
- [ ] Configurar PWA com Service Worker
