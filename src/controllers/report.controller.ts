import { Request, Response } from 'express';
import * as reportService from '../services/report.service';
import { success } from '../utils/api-response';
import { optionalDateQuery, optionalEnumQuery, optionalIntQuery } from '../utils/query';

const TREND_GROUP_BY = ['daily', 'weekly', 'monthly', 'yearly'] as const;

function parseCommonFilters(req: Request): reportService.ReportFilters {
  return {
    doctorId: optionalIntQuery(req.query.doctorId, 'doctorId'),
    departmentId: optionalIntQuery(req.query.departmentId, 'departmentId'),
    fromDate: optionalDateQuery(req.query.fromDate, 'fromDate'),
    toDate: optionalDateQuery(req.query.toDate, 'toDate'),
  };
}

function parseDepartmentScope(req: Request): reportService.DoctorReportFilters {
  return {
    departmentId: optionalIntQuery(req.query.departmentId, 'departmentId'),
    fromDate: optionalDateQuery(req.query.fromDate, 'fromDate'),
    toDate: optionalDateQuery(req.query.toDate, 'toDate'),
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

export async function getStatusSummaryReport(req: Request, res: Response) {
  const report = await reportService.getStatusSummaryReport(parseCommonFilters(req));
  res.status(200).json(success('Appointment status summary generated', report));
}

export async function getAppointmentTrendReport(req: Request, res: Response) {
  const groupBy = optionalEnumQuery(req.query.groupBy, 'groupBy', TREND_GROUP_BY) ?? 'monthly';
  const report = await reportService.getAppointmentTrendReport({ ...parseCommonFilters(req), groupBy });
  res.status(200).json(success('Appointment trend report generated', report));
}

export async function getDoctorReport(req: Request, res: Response) {
  const report = await reportService.getDoctorReport(parseDepartmentScope(req));
  res.status(200).json(success('Doctor report generated', report));
}

export async function getDepartmentReport(req: Request, res: Response) {
  const report = await reportService.getDepartmentReport(parseDepartmentScope(req));
  res.status(200).json(success('Department report generated', report));
}
