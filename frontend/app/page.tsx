import { AutocompleteInput } from "@/components/autocomplete/AutocompleteInput";
import styles from "./page.module.css";

export default function Home() {
  return (
    <div className={styles.page}>
      <main className={styles.main}>
        <div className={styles.header}>
          <h1 className={styles.title}>Portal de Transparência Municipal</h1>
          <p className={styles.subtitle}>
            Consulte indicadores públicos de qualquer município brasileiro
          </p>
        </div>
        
        <div className={styles.searchSection}>
          <AutocompleteInput />
        </div>

        <div className={styles.info}>
          <p>
            Digite o nome de uma cidade para visualizar dados históricos de
            Educação, Saúde, Segurança e Saneamento.
          </p>
        </div>
      </main>
    </div>
  );
}
