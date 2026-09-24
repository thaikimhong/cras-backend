import { SelectQueryBuilder } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { TimeSlot } from '../entities/time-slot.entity';
import { Booking, BOOKING_STATUSES, BookingStatus } from '../entities/booking.entity';
import { BadRequestError } from '../utils/errors';

const timeSlotRepository = AppDataSource.getRepository(TimeSlot);
const bookingRepository = AppDataSource.getRepository(Booking);

export interface ReportFilters {
  doctorId?: number;
  departmentId?: number;
  fromDate?: string;
  toDate?: string;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildSlotQuery(filters: ReportFilters): SelectQueryBuilder<TimeSlot> {
  const qb = timeSlotRepository.createQueryBuilder('slot').leftJoin('slot.doctor', 'doctor');
  if (filters.doctorId !== undefined) {
    qb.andWhere('slot.doctorId = :doctorId', { doctorId: filters.doctorId });
  }
  if (filters.departmentId !== undefined) {
    qb.andWhere('doctor.departmentId = :departmentId', { departmentId: filters.departmentId });
  }
  if (filters.fromDate !== undefined) {
    qb.andWhere('slot.appointmentDate >= :fromDate', { fromDate: filters.fromDate });
  }
  if (filters.toDate !== undefined) {
    qb.andWhere('slot.appointmentDate <= :toDate', { toDate: filters.toDate });
  }
  return qb;
}

function buildBookingQuery(filters: ReportFilters): SelectQueryBuilder<Booking> {
  const qb = bookingRepository
    .createQueryBuilder('booking')
    .leftJoin('booking.slot', 'slot')
    .leftJoin('slot.doctor', 'doctor');
  if (filters.doctorId !== undefined) {
    qb.andWhere('slot.doctorId = :doctorId', { doctorId: filters.doctorId });
  }
  if (filters.departmentId !== undefined) {
    qb.andWhere('doctor.departmentId = :departmentId', { departmentId: filters.departmentId });
  }
  if (filters.fromDate !== undefined) {
    qb.andWhere('slot.appointmentDate >= :fromDate', { fromDate: filters.fromDate });
  }
  if (filters.toDate !== undefined) {
    qb.andWhere('slot.appointmentDate <= :toDate', { toDate: filters.toDate });
  }
  return qb;
}

export interface OccupancyReport {
  totalSlots: number;
  occupiedSlots: number;
  availableSlots: number;
  occupancyRate: number;
}

export async function getOccupancyReport(filters: ReportFilters): Promise<OccupancyReport> {
  const totalSlots = await buildSlotQuery(filters).getCount();
  const occupiedSlots = await buildSlotQuery(filters)
    .andWhere("slot.status IN ('booked', 'completed')")
    .getCount();
  const availableSlots = await buildSlotQuery(filters).andWhere("slot.status = 'available'").getCount();

  return {
    totalSlots,
    occupiedSlots,
    availableSlots,
    occupancyRate: totalSlots > 0 ? round2((occupiedSlots / totalSlots) * 100) : 0,
  };
}

export interface NoShowReport {
  totalAppointments: number;
  noShowAppointments: number;
  noShowRate: number;
}

export async function getNoShowReport(filters: ReportFilters): Promise<NoShowReport> {
  const totalAppointments = await buildBookingQuery(filters).getCount();
  const noShowAppointments = await buildBookingQuery(filters).andWhere("booking.status = 'no_show'").getCount();

  return {
    totalAppointments,
    noShowAppointments,
    noShowRate: totalAppointments > 0 ? round2((noShowAppointments / totalAppointments) * 100) : 0,
  };
}

export type TrendGroupBy = 'daily' | 'weekly' | 'monthly' | 'yearly';

const PERIOD_EXPRESSIONS: Record<TrendGroupBy, string> = {
  daily: "DATE_FORMAT(slot.appointmentDate, '%Y-%m-%d')",
  weekly: "DATE_FORMAT(slot.appointmentDate, '%x-W%v')",
  monthly: "DATE_FORMAT(slot.appointmentDate, '%Y-%m')",
  yearly: "DATE_FORMAT(slot.appointmentDate, '%Y')",
};

export interface TrendFilters extends ReportFilters {
  groupBy: TrendGroupBy;
}

export interface TrendPoint {
  period: string;
  appointments: number;
}

export async function getAppointmentTrendReport(filters: TrendFilters): Promise<TrendPoint[]> {
  if (!Object.hasOwn(PERIOD_EXPRESSIONS, filters.groupBy)) {
    throw new BadRequestError('groupBy must be one of: daily, weekly, monthly, yearly');
  }

  const periodExpr = PERIOD_EXPRESSIONS[filters.groupBy];
  const rows = await buildBookingQuery(filters)
    .select(periodExpr, 'period')
    .addSelect('COUNT(*)', 'appointments')
    .groupBy('period')
    .orderBy('period', 'ASC')
    .getRawMany<{ period: string; appointments: string }>();

  return rows.map((row) => ({ period: row.period, appointments: Number(row.appointments) }));
}

export interface DoctorReportFilters {
  departmentId?: number;
  fromDate?: string;
  toDate?: string;
}

export interface DoctorReportRow {
  doctor: { id: number; fullName: string };
  department: { id: number; name: string } | null;
  totalSlots: number;
  bookedSlots: number;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShows: number;
  occupancyRate: number;
}

export async function getDoctorReport(filters: DoctorReportFilters): Promise<DoctorReportRow[]> {
  const doctorFilter: ReportFilters = { departmentId: filters.departmentId, fromDate: filters.fromDate, toDate: filters.toDate };

  const doctorRows = await buildSlotQuery(doctorFilter)
    .leftJoin('doctor.department', 'department')
    .select('doctor.id', 'doctorId')
    .addSelect('doctor.fullName', 'doctorFullName')
    .addSelect('department.id', 'departmentId')
    .addSelect('department.name', 'departmentName')
    .groupBy('doctor.id')
    .addGroupBy('department.id')
    .getRawMany<{ doctorId: number; doctorFullName: string; departmentId: number | null; departmentName: string | null }>();

  const rows: DoctorReportRow[] = [];
  for (const doctorRow of doctorRows) {
    const perDoctorFilter: ReportFilters = { ...doctorFilter, doctorId: doctorRow.doctorId };

    const totalSlots = await buildSlotQuery(perDoctorFilter).getCount();
    const bookedSlots = await buildSlotQuery(perDoctorFilter)
      .andWhere("slot.status IN ('booked', 'completed')")
      .getCount();
    const totalAppointments = await buildBookingQuery(perDoctorFilter).getCount();
    const completedAppointments = await buildBookingQuery(perDoctorFilter)
      .andWhere("booking.status = 'completed'")
      .getCount();
    const cancelledAppointments = await buildBookingQuery(perDoctorFilter)
      .andWhere("booking.status = 'cancelled'")
      .getCount();
    const noShows = await buildBookingQuery(perDoctorFilter).andWhere("booking.status = 'no_show'").getCount();

    rows.push({
      doctor: { id: doctorRow.doctorId, fullName: doctorRow.doctorFullName },
      department: doctorRow.departmentId ? { id: doctorRow.departmentId, name: doctorRow.departmentName as string } : null,
      totalSlots,
      bookedSlots,
      totalAppointments,
      completedAppointments,
      cancelledAppointments,
      noShows,
      occupancyRate: totalSlots > 0 ? round2((bookedSlots / totalSlots) * 100) : 0,
    });
  }

  return rows;
}

export interface StatusSummaryReport {
  totalAppointments: number;
  byStatus: Record<BookingStatus, number>;
}

export async function getStatusSummaryReport(filters: ReportFilters): Promise<StatusSummaryReport> {
  const rows = await buildBookingQuery(filters)
    .select('booking.status', 'status')
    .addSelect('COUNT(*)', 'count')
    .groupBy('booking.status')
    .getRawMany<{ status: BookingStatus; count: string }>();

  const byStatus = Object.fromEntries(BOOKING_STATUSES.map((status) => [status, 0])) as Record<BookingStatus, number>;
  for (const row of rows) {
    byStatus[row.status] = Number(row.count);
  }

  return {
    totalAppointments: Object.values(byStatus).reduce((sum, count) => sum + count, 0),
    byStatus,
  };
}

export interface DepartmentReportRow {
  department: { id: number; name: string };
  totalSlots: number;
  bookedSlots: number;
  totalAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
  noShows: number;
  occupancyRate: number;
}

/**
 * Department workload. A slot/booking belongs to the department of the
 * slot's doctor. Two grouped queries (slots, bookings), merged by department
 * — conditional SUM(CASE ...) does the per-status counting inside MySQL.
 */
export async function getDepartmentReport(filters: DoctorReportFilters): Promise<DepartmentReportRow[]> {
  const scope: ReportFilters = { departmentId: filters.departmentId, fromDate: filters.fromDate, toDate: filters.toDate };

  const slotRows = await buildSlotQuery(scope)
    .innerJoin('doctor.department', 'department')
    .select('department.id', 'departmentId')
    .addSelect('department.name', 'departmentName')
    .addSelect('COUNT(*)', 'totalSlots')
    .addSelect("SUM(CASE WHEN slot.status IN ('booked', 'completed') THEN 1 ELSE 0 END)", 'bookedSlots')
    .groupBy('department.id')
    .addGroupBy('department.name')
    .orderBy('department.id', 'ASC')
    .getRawMany<{ departmentId: number; departmentName: string; totalSlots: string; bookedSlots: string }>();

  const bookingRows = await buildBookingQuery(scope)
    .innerJoin('doctor.department', 'department')
    .select('department.id', 'departmentId')
    .addSelect('COUNT(*)', 'totalAppointments')
    .addSelect("SUM(CASE WHEN booking.status = 'completed' THEN 1 ELSE 0 END)", 'completedAppointments')
    .addSelect("SUM(CASE WHEN booking.status = 'cancelled' THEN 1 ELSE 0 END)", 'cancelledAppointments')
    .addSelect("SUM(CASE WHEN booking.status = 'no_show' THEN 1 ELSE 0 END)", 'noShows')
    .groupBy('department.id')
    .getRawMany<{
      departmentId: number;
      totalAppointments: string;
      completedAppointments: string;
      cancelledAppointments: string;
      noShows: string;
    }>();

  const bookingsByDepartment = new Map(bookingRows.map((row) => [Number(row.departmentId), row]));

  // Every booking has a slot, so any department with bookings also has slot
  // rows — iterating slot rows covers every department with activity.
  return slotRows.map((slotRow) => {
    const bookings = bookingsByDepartment.get(Number(slotRow.departmentId));
    const totalSlots = Number(slotRow.totalSlots);
    const bookedSlots = Number(slotRow.bookedSlots);
    return {
      department: { id: Number(slotRow.departmentId), name: slotRow.departmentName },
      totalSlots,
      bookedSlots,
      totalAppointments: Number(bookings?.totalAppointments ?? 0),
      completedAppointments: Number(bookings?.completedAppointments ?? 0),
      cancelledAppointments: Number(bookings?.cancelledAppointments ?? 0),
      noShows: Number(bookings?.noShows ?? 0),
      occupancyRate: totalSlots > 0 ? round2((bookedSlots / totalSlots) * 100) : 0,
    };
  });
}
