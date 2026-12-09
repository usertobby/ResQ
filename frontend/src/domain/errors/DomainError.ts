export interface ValidationErrorDetail {
  field: string;
  message: string;
}

export class DomainError extends Error {
  constructor(
    public readonly status: number,
    message: string,
    public readonly code?: string,
    public readonly details?: ValidationErrorDetail[],
  ) {
    super(message);
    this.name = "DomainError";
  }
}
