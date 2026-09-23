import { SelectQueryBuilder } from 'typeorm';
import { AppDataSource } from '../config/data-source';
import { TimeSlot } from '../entities/time-slot.entity';
import { Booking } from '../entities/booking.entity';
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

/**
 * "Occupied" = slots that were actually used (booked or completed).
 * "Total usable" here means every slot matching the filters, including
 * blocked/cancelled ones — a simple, defensible definition for an academic
 * project. If a narrower "usable capacity" definition (e.g. excluding
 * blocked slots) is wanted later, this is the one place to change it.
 */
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

/**
 * Grouped by the appointment's actual date (time_slots.appointmentDate), not
 * when the booking was created — "appointment volume for September" should
 * mean appointments happening in September, regardless of when they were
 * booked.
 */
export async function getAppointmentTrendReport(filters: TrendFilters): Promise<TrendPoint[]> {
  if (!(filters.groupBy in PERIOD_EXPRESSIONS)) {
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
      completedAppointments,
      cancelledAppointments,
      noShows,
      occupancyRate: totalSlots > 0 ? round2((bookedSlots / totalSlots) * 100) : 0,
    });
  }

  return rows;
}
