import { Request, Response } from 'express';
import * as reportService from '../services/report.service';
import { success } from '../utils/api-response';
import { BadRequestError } from '../utils/errors';

function parseOptionalIntQuery(raw: unknown): number | undefined {
  if (raw === undefined) return undefined;
  const value = Number(raw);
  if (!Number.isInteger(value)) {
    throw new BadRequestError('Invalid numeric query parameter');
  }
  return value;
}

function parseOptionalDateQuery(raw: unknown): string | undefined {
  return typeof raw === 'string' ? raw : undefined;
}

function parseCommonFilters(req: Request): reportService.ReportFilters {
  return {
    doctorId: parseOptionalIntQuery(req.query.doctorId),
    departmentId: parseOptionalIntQuery(req.query.departmentId),
    fromDate: parseOptionalDateQuery(req.query.fromDate),
    toDate: parseOptionalDateQuery(req.query.toDate),
  };
}

export async function getOccupancyReport(req: Request, res: Response) {
  const report = await reportService.getOccupancyReport(parseCommonFilters(req));
  res.status(200).json(success('Occupancy report generated', report));
}

export async function getNoShowReport(req: Request, res: Response) {
  const report = await reportService.getNoShowReport(parseCommonFilters(req));
  res.status(200).json(success('No-show report generated', report));
}

export async function getAppointmentTrendReport(req: Request, res: Response) {
  const groupBy = typeof req.query.groupBy === 'string' ? req.query.groupBy : 'monthly';
  const report = await reportService.getAppointmentTrendReport({
    ...parseCommonFilters(req),
    groupBy: groupBy as reportService.TrendGroupBy,
  });
  res.status(200).json(success('Appointment trend report generated', report));
}

export async function getDoctorReport(req: Request, res: Response) {
  const report = await reportService.getDoctorReport({
    departmentId: parseOptionalIntQuery(req.query.departmentId),
    fromDate: parseOptionalDateQuery(req.query.fromDate),
    toDate: parseOptionalDateQuery(req.query.toDate),
  });
  res.status(200).json(success('Doctor report generated', report));
}
