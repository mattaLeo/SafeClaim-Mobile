export interface User {
  id?: number;
  nome: string;
  cognome: string;
  cf: string;
  email: string;
  password_hash: string;
  ruolo?: 'automobilista' | 'perito' | 'assicuratore';
  telefono?: string;
  nome_compagnia?: string;
  id_compagnia?: number;
}
