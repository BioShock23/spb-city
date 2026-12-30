/** город разобран, можно просить плитки */
export interface ReadyReply {
  ready: 1;
}

/** не вышло; номер и вид есть, когда просили плитку */
export interface FailureReply {
  error: string;
  tileIndex?: number;
  kind?: number;
}
