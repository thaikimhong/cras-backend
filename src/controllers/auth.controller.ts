import { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { getSafeUserById } from '../services/user.service';
import { success } from '../utils/api-response';
import { UnauthorizedError } from '../utils/errors';
import { LoginDto, RegisterDto } from '../validation/auth.validation';

export async function login(req: Request, res: Response) {
  const { username, password } = req.body as LoginDto;
  const result = await authService.login(username, password);
  res.status(200).json(success('Login successful', result));
}

export async function register(req: Request, res: Response) {
  const dto = req.body as RegisterDto;
  const result = await authService.register(dto);
  res.status(201).json(success('Registration successful', result));
}

export async function me(req: Request, res: Response) {
  if (!req.user) {
    throw new UnauthorizedError('Authentication required');
  }
  const user = await getSafeUserById(req.user.sub);
  res.status(200).json(success('Current user retrieved', user));
}
