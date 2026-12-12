export interface IMasterRepository<T extends { id: number }> {
  list(): Promise<T[]>;
  create(input: Omit<T, "id">): Promise<T>;
  update(id: number, input: Omit<T, "id">): Promise<T>;
  delete(id: number): Promise<void>;
}
