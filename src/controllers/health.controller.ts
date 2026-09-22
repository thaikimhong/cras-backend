import { Request, Response } from 'express';
import { AppDataSource } from '../config/data-source';
import { success } from '../utils/api-response';

export function getHealth(_req: Request, res: Response) {
  const database = AppDataSource.isInitialized ? 'connected' : 'disconnected';
  res.status(200).json(success('CRAS API is running', { database }));
}
