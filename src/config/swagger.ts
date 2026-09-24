const errorResponse = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    message: { type: 'string' },
  },
};

const roleRef = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'admin' },
  },
};

const branchRef = {
  type: 'object',
  nullable: true,
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'Kimhong Clinic' },
  },
};

const departmentRef = {
  type: 'object',
  nullable: true,
  properties: {
    id: { type: 'integer', example: 1 },
    name: { type: 'string', example: 'General Medicine' },
  },
};

const safeUser = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    username: { type: 'string', example: 'sothea' },
    fullName: { type: 'string', example: 'Sothea Chan' },
    email: { type: 'string', nullable: true, example: 'sothea@clinic.com' },
    tel: { type: 'string', nullable: true, example: '012111222' },
    gender: { type: 'string', nullable: true, example: 'male' },
    dateOfBirth: { type: 'string', format: 'date', nullable: true },
    specialization: { type: 'string', nullable: true },
    isActive: { type: 'boolean', example: true },
    role: roleRef,
    branch: branchRef,
    department: departmentRef,
    createdAt: { type: 'string', format: 'date-time' },
    updatedAt: { type: 'string', format: 'date-time' },
  },
};

export const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'CRAS API',
    description: 'Clinic Resource & Appointment Scheduler backend API.',
    version: '1.0.0',
  },
  servers: [{ url: '/api/v1' }],
  tags: [
    { name: 'Health', description: 'Service status' },
    { name: 'Auth', description: 'Authentication' },
    { name: 'Users', description: 'User governance (admin only)' },
    { name: 'Branches', description: 'Clinic branches (admin only)' },
    { name: 'Departments', description: 'Clinical departments (admin only)' },
    { name: 'Rooms', description: 'Rooms, scoped to a branch. Read: admin/receptionist. Write: admin only.' },
    {
      name: 'Doctors',
      description: 'Doctor management — users with the doctor role. Read: admin/receptionist. Write: admin only.',
    },
    {
      name: 'TimeSlots',
      description:
        'Manually created appointment slots. Reads: any authenticated role. ' +
        'Writes: admin/receptionist only. No auto-generation — one request creates exactly one slot.',
    },
    {
      name: 'Bookings',
      description:
        'Patient bookings against an available time slot. Patients create/view/cancel their own; ' +
        'admin/receptionist manage the full lifecycle (check-in, complete, no-show).',
    },
    {
      name: 'Payments',
      description:
        'Payment records for bookings, recorded by staff (admin/receptionist). A patient sees their ' +
        'own payment info nested inside their own booking detail instead of a dedicated endpoint.',
    },
    {
      name: 'Reports',
      description: 'MIS/reporting endpoints (admin only): occupancy, no-show rate, appointment trend, doctor-level stats.',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Role: roleRef,
      Branch: branchRef,
      Department: departmentRef,
      SafeUser: safeUser,
      ErrorResponse: errorResponse,
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'sothea' },
          password: { type: 'string', format: 'password', example: 'Passw0rd!' },
        },
      },
      LoginResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string', example: 'Login successful' },
          data: {
            type: 'object',
            properties: {
              accessToken: { type: 'string' },
              user: {
                type: 'object',
                properties: {
                  id: { type: 'integer' },
                  username: { type: 'string' },
                  fullName: { type: 'string' },
                  role: roleRef,
                  branchId: { type: 'integer', nullable: true },
                  departmentId: { type: 'integer', nullable: true },
                },
              },
            },
          },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['username', 'password', 'fullName', 'tel'],
        properties: {
          username: { type: 'string', minLength: 3, maxLength: 50 },
          password: { type: 'string', minLength: 6, format: 'password' },
          fullName: { type: 'string', maxLength: 100 },
          tel: {
            type: 'string',
            minLength: 6,
            maxLength: 20,
            description:
              'Required. If this phone number matches an existing guest-booking record, this registration claims it (past guest bookings become visible under the new account) instead of creating a duplicate patient.',
          },
          email: { type: 'string', format: 'email' },
        },
      },
      MeResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: safeUser,
        },
      },
      CreateUserRequest: {
        type: 'object',
        required: ['username', 'password', 'fullName', 'roleId'],
        properties: {
          username: { type: 'string', minLength: 3, maxLength: 50 },
          password: { type: 'string', minLength: 8, format: 'password' },
          fullName: { type: 'string', maxLength: 100 },
          roleId: { type: 'integer' },
          email: { type: 'string', format: 'email' },
          tel: { type: 'string' },
          gender: { type: 'string' },
          dateOfBirth: { type: 'string', format: 'date' },
          specialization: { type: 'string' },
          branchId: { type: 'integer', nullable: true },
          departmentId: { type: 'integer', nullable: true },
          description: { type: 'string' },
        },
      },
      UpdateUserRequest: {
        type: 'object',
        properties: {
          password: { type: 'string', minLength: 8, format: 'password' },
          fullName: { type: 'string' },
          roleId: { type: 'integer' },
          email: { type: 'string', format: 'email' },
          tel: { type: 'string' },
          gender: { type: 'string' },
          dateOfBirth: { type: 'string', format: 'date' },
          specialization: { type: 'string' },
          branchId: { type: 'integer', nullable: true },
          departmentId: { type: 'integer', nullable: true },
          description: { type: 'string' },
        },
      },
      UpdateUserStatusRequest: {
        type: 'object',
        required: ['isActive'],
        properties: {
          isActive: { type: 'boolean' },
        },
      },
      UserListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              data: { type: 'array', items: safeUser },
              total: { type: 'integer' },
              page: { type: 'integer' },
              limit: { type: 'integer' },
            },
          },
        },
      },
      UserResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: safeUser,
        },
      },
      BranchFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'Kimhong Clinic' },
          logo: { type: 'string', nullable: true, example: 'https://clinic.com/logo.png' },
          phone: { type: 'string', nullable: true, example: '023999111' },
          address: { type: 'string', nullable: true, example: 'St. 252, Phnom Penh, Cambodia' },
          description: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateBranchRequest: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', maxLength: 100 },
          logo: { type: 'string', maxLength: 255 },
          phone: { type: 'string', maxLength: 20 },
          address: { type: 'string' },
          description: { type: 'string' },
        },
      },
      UpdateBranchRequest: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 100 },
          logo: { type: 'string', maxLength: 255 },
          phone: { type: 'string', maxLength: 20 },
          address: { type: 'string' },
          description: { type: 'string' },
        },
      },
      BranchResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/BranchFull' },
        },
      },
      BranchListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/BranchFull' } },
        },
      },
      DepartmentFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          name: { type: 'string', example: 'General Medicine' },
          description: { type: 'string', nullable: true },
        },
      },
      CreateDepartmentRequest: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', maxLength: 100 },
          description: { type: 'string' },
        },
      },
      UpdateDepartmentRequest: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 100 },
          description: { type: 'string' },
        },
      },
      DepartmentResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/DepartmentFull' },
        },
      },
      DepartmentListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/DepartmentFull' } },
        },
      },
      RoomFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          roomNumber: { type: 'string', example: '101' },
          floor: { type: 'string', nullable: true, example: '1st Floor' },
          description: { type: 'string', nullable: true },
          branch: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'Kimhong Clinic' },
            },
          },
        },
      },
      CreateRoomRequest: {
        type: 'object',
        required: ['branchId', 'roomNumber'],
        properties: {
          branchId: { type: 'integer', example: 1 },
          roomNumber: { type: 'string', maxLength: 20, example: '101' },
          floor: { type: 'string', maxLength: 20 },
          description: { type: 'string' },
        },
      },
      UpdateRoomRequest: {
        type: 'object',
        properties: {
          branchId: { type: 'integer' },
          roomNumber: { type: 'string', maxLength: 20 },
          floor: { type: 'string', maxLength: 20 },
          description: { type: 'string' },
        },
      },
      RoomResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/RoomFull' },
        },
      },
      RoomListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/RoomFull' } },
        },
      },
      DoctorFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 3 },
          username: { type: 'string', example: 'dr.visal' },
          fullName: { type: 'string', example: 'Dr. Visal Sok' },
          email: { type: 'string', nullable: true, example: 'visal.sok@clinic.com' },
          tel: { type: 'string', nullable: true, example: '012555666' },
          gender: { type: 'string', nullable: true, example: 'male' },
          dateOfBirth: { type: 'string', format: 'date', nullable: true },
          specialization: { type: 'string', nullable: true, example: 'General Practitioner' },
          isActive: { type: 'boolean', example: true },
          branch: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'Kimhong Clinic' },
            },
          },
          department: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'General Medicine' },
            },
          },
          description: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateDoctorRequest: {
        type: 'object',
        required: ['username', 'password', 'fullName', 'branchId', 'departmentId'],
        description: 'The doctor role is assigned automatically by the server; no role field is accepted here.',
        properties: {
          username: { type: 'string', minLength: 3, maxLength: 50 },
          password: { type: 'string', minLength: 8, format: 'password' },
          fullName: { type: 'string', maxLength: 100 },
          branchId: { type: 'integer', example: 1 },
          departmentId: { type: 'integer', example: 1 },
          email: { type: 'string', format: 'email' },
          tel: { type: 'string', maxLength: 20 },
          gender: { type: 'string', maxLength: 10 },
          dateOfBirth: { type: 'string', format: 'date' },
          specialization: { type: 'string', maxLength: 100 },
          description: { type: 'string' },
        },
      },
      UpdateDoctorRequest: {
        type: 'object',
        description:
          'role/roleId and username cannot be changed through this endpoint. ' +
          'branchId/departmentId may be changed but not cleared (null is rejected with 400).',
        properties: {
          fullName: { type: 'string', maxLength: 100 },
          email: { type: 'string', format: 'email' },
          tel: { type: 'string', maxLength: 20 },
          gender: { type: 'string', maxLength: 10 },
          dateOfBirth: { type: 'string', format: 'date' },
          specialization: { type: 'string', maxLength: 100 },
          branchId: { type: 'integer' },
          departmentId: { type: 'integer' },
          description: { type: 'string' },
        },
      },
      DoctorResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/DoctorFull' },
        },
      },
      DoctorListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/DoctorFull' } },
        },
      },
      TimeSlotFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          doctor: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 3 },
              username: { type: 'string', example: 'dr.visal' },
              fullName: { type: 'string', example: 'Dr. Visal Sok' },
            },
          },
          department: {
            type: 'object',
            nullable: true,
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'General Medicine' },
            },
          },
          room: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              roomNumber: { type: 'string', example: 'Room 101' },
              branchId: { type: 'integer', example: 1 },
            },
          },
          branch: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              name: { type: 'string', example: 'Kimhong Clinic' },
            },
          },
          appointmentDate: { type: 'string', format: 'date', example: '2026-09-25' },
          startTime: { type: 'string', example: '08:00' },
          endTime: { type: 'string', example: '08:20' },
          status: {
            type: 'string',
            example: 'available',
            enum: ['available', 'booked', 'completed', 'blocked', 'cancelled'],
          },
          description: { type: 'string', nullable: true },
          createdBy: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 2 },
              username: { type: 'string', example: 'bopha' },
              fullName: { type: 'string', example: 'Bopha Keo' },
            },
          },
        },
      },
      CreateTimeSlotRequest: {
        type: 'object',
        required: ['doctorId', 'roomId', 'appointmentDate', 'startTime', 'endTime'],
        description:
          'createdBy and status are never accepted from the client: createdBy is taken from the ' +
          'authenticated user, and status always starts as "available".',
        properties: {
          doctorId: { type: 'integer', example: 3 },
          roomId: { type: 'integer', example: 1 },
          appointmentDate: { type: 'string', format: 'date', example: '2026-09-25' },
          startTime: { type: 'string', example: '08:00' },
          endTime: { type: 'string', example: '08:20' },
          description: { type: 'string', example: 'Morning consultation' },
        },
      },
      UpdateTimeSlotRequest: {
        type: 'object',
        description:
          'Every field is optional, but the resulting slot is fully re-validated the same way as ' +
          'creation (doctor active, branch match, overlap checks). If the slot already has a booking, ' +
          'doctorId/roomId/appointmentDate/startTime/endTime cannot be changed (409); description still can.',
        properties: {
          doctorId: { type: 'integer' },
          roomId: { type: 'integer' },
          appointmentDate: { type: 'string', format: 'date' },
          startTime: { type: 'string' },
          endTime: { type: 'string' },
          description: { type: 'string' },
        },
      },
      TimeSlotResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/TimeSlotFull' },
        },
      },
      TimeSlotListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/TimeSlotFull' } },
        },
      },
      BookingFull: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'BK-000002' },
          patient: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 5 },
              username: { type: 'string', example: 'mony' },
              fullName: { type: 'string', example: 'Mony Heng' },
              tel: { type: 'string', nullable: true, example: '012345678' },
            },
          },
          slot: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 3 },
              doctor: {
                type: 'object',
                properties: {
                  id: { type: 'integer', example: 4 },
                  fullName: { type: 'string', example: 'Dr. Dara Meak' },
                },
              },
              department: {
                type: 'object',
                nullable: true,
                properties: {
                  id: { type: 'integer', example: 2 },
                  name: { type: 'string', example: 'Dermatology' },
                },
              },
              room: {
                type: 'object',
                properties: {
                  id: { type: 'integer', example: 2 },
                  roomNumber: { type: 'string', example: 'Room 102' },
                },
              },
              branch: {
                type: 'object',
                properties: {
                  id: { type: 'integer', example: 1 },
                  name: { type: 'string', example: 'Kimhong Clinic' },
                },
              },
              appointmentDate: { type: 'string', format: 'date', example: '2026-09-05' },
              startTime: { type: 'string', example: '10:00:00' },
              endTime: { type: 'string', example: '10:20:00' },
            },
          },
          status: {
            type: 'string',
            example: 'confirmed',
            enum: ['pending_payment', 'confirmed', 'arrived', 'completed', 'no_show', 'cancelled'],
          },
          complaintNotes: { type: 'string', nullable: true, example: 'Headache and fever' },
          payment: {
            type: 'object',
            nullable: true,
            properties: {
              id: { type: 'integer', example: 1 },
              paymentStatus: { type: 'string', example: 'paid', enum: ['unpaid', 'paid', 'refunded'] },
              amount: { type: 'string', example: '15.00' },
            },
          },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      CreateBookingRequest: {
        type: 'object',
        required: ['slotId'],
        description:
          'status, id, createdAt, and updatedAt are never accepted from the client. ' +
          'patientId: a patient must NOT send it (their own id comes from the JWT; sending it returns 400). ' +
          'Admin/receptionist MUST send it (booking on behalf of a patient, e.g. a phone call to the counter); ' +
          'it must reference an active user with the patient role, otherwise 404/400. ' +
          'No account? Omit the Authorization header and send guestName + guestPhone instead (guestEmail optional). ' +
          'The first booking for a given guestPhone creates a patient record behind the scenes; a repeat ' +
          'guestPhone reuses that same record.',
        properties: {
          slotId: { type: 'integer', example: 3 },
          patientId: { type: 'integer', example: 5, description: 'Staff only — the patient being booked for.' },
          complaintNotes: { type: 'string', example: 'Headache and fever' },
          guestName: { type: 'string', example: 'Walk-in Guest', description: 'Required instead of patientId when booking without an account.' },
          guestPhone: { type: 'string', example: '012345678', description: 'Required instead of patientId when booking without an account. Identifies the guest across repeat bookings.' },
          guestEmail: { type: 'string', format: 'email', example: 'guest@example.com' },
        },
      },
      BookingResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/BookingFull' },
        },
      },
      BookingListResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { type: 'array', items: { $ref: '#/components/schemas/BookingFull' } },
        },
      },
      PaymentFull: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 1 },
          bookingId: { type: 'string', example: 'BK-000001' },
          paymentMethod: { type: 'string', nullable: true, enum: ['cash', 'card', 'bank_transfer', 'qr'] },
          amount: { type: 'string', example: '15.00' },
          paymentStatus: { type: 'string', enum: ['unpaid', 'paid', 'refunded'], example: 'paid' },
          transactionRef: { type: 'string', nullable: true, example: 'TRX-000001' },
          description: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      CreatePaymentRequest: {
        type: 'object',
        required: ['bookingId', 'amount'],
        properties: {
          bookingId: { type: 'string', example: 'BK-000001' },
          amount: { type: 'number', format: 'float', example: 15.0 },
          paymentMethod: { type: 'string', enum: ['cash', 'card', 'bank_transfer', 'qr'] },
          paymentStatus: { type: 'string', enum: ['unpaid', 'paid', 'refunded'], default: 'unpaid' },
          transactionRef: { type: 'string', example: 'TRX-000001' },
          description: { type: 'string' },
        },
      },
      UpdatePaymentRequest: {
        type: 'object',
        description: 'Cannot modify a refunded payment (terminal state).',
        properties: {
          amount: { type: 'number', format: 'float' },
          paymentMethod: { type: 'string', enum: ['cash', 'card', 'bank_transfer', 'qr'] },
          transactionRef: { type: 'string' },
          description: { type: 'string' },
        },
      },
      UpdatePaymentStatusRequest: {
        type: 'object',
        required: ['paymentStatus'],
        description: 'Allowed transitions: unpaid → paid, paid → refunded. No other transition is permitted.',
        properties: {
          paymentStatus: { type: 'string', enum: ['unpaid', 'paid', 'refunded'] },
        },
      },
      PaymentResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: { $ref: '#/components/schemas/PaymentFull' },
        },
      },
      OccupancyReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              totalSlots: { type: 'integer', example: 40 },
              occupiedSlots: { type: 'integer', example: 25 },
              availableSlots: { type: 'integer', example: 12 },
              occupancyRate: { type: 'number', example: 62.5 },
            },
          },
        },
      },
      NoShowReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              totalAppointments: { type: 'integer', example: 50 },
              noShowAppointments: { type: 'integer', example: 4 },
              noShowRate: { type: 'number', example: 8.0 },
            },
          },
        },
      },
      AppointmentTrendReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                period: { type: 'string', example: '2026-09' },
                appointments: { type: 'integer', example: 120 },
              },
            },
          },
        },
      },
      DoctorReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                doctor: {
                  type: 'object',
                  properties: { id: { type: 'integer' }, fullName: { type: 'string', example: 'Dr. Dara Meak' } },
                },
                department: {
                  type: 'object',
                  nullable: true,
                  properties: { id: { type: 'integer' }, name: { type: 'string', example: 'Dermatology' } },
                },
                totalSlots: { type: 'integer', example: 20 },
                bookedSlots: { type: 'integer', example: 15 },
                completedAppointments: { type: 'integer', example: 10 },
                cancelledAppointments: { type: 'integer', example: 2 },
                totalAppointments: { type: 'integer', example: 16 },
                noShows: { type: 'integer', example: 3 },
                occupancyRate: { type: 'number', example: 75.0 },
              },
            },
          },
        },
      },
      StatusSummaryReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'object',
            properties: {
              totalAppointments: { type: 'integer', example: 42 },
              byStatus: {
                type: 'object',
                properties: {
                  pending_payment: { type: 'integer', example: 0 },
                  confirmed: { type: 'integer', example: 20 },
                  arrived: { type: 'integer', example: 5 },
                  completed: { type: 'integer', example: 12 },
                  no_show: { type: 'integer', example: 3 },
                  cancelled: { type: 'integer', example: 2 },
                },
              },
            },
          },
        },
      },
      DepartmentReportResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          message: { type: 'string' },
          data: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                department: {
                  type: 'object',
                  properties: { id: { type: 'integer' }, name: { type: 'string', example: 'General Medicine' } },
                },
                totalSlots: { type: 'integer', example: 40 },
                bookedSlots: { type: 'integer', example: 30 },
                totalAppointments: { type: 'integer', example: 30 },
                completedAppointments: { type: 'integer', example: 20 },
                cancelledAppointments: { type: 'integer', example: 4 },
                noShows: { type: 'integer', example: 6 },
                occupancyRate: { type: 'number', example: 75.0 },
              },
            },
          },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: 'Missing, invalid, or expired token',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      Forbidden: {
        description: 'Authenticated but not permitted',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      NotFound: {
        description: 'Resource not found',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      BadRequest: {
        description: 'Validation error',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
      Conflict: {
        description: 'Business conflict (e.g. duplicate username)',
        content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Check API and database status',
        responses: {
          '200': {
            description: 'API is running',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string', example: 'CRAS API is running' },
                    data: {
                      type: 'object',
                      properties: { database: { type: 'string', example: 'connected' } },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in with username and password',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: {
          '200': {
            description: 'Login successful',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Self-register a patient account (claims a matching guest-booking record by phone, if any)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterRequest' } } },
        },
        responses: {
          '201': {
            description: 'Registration successful',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '409': { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get the currently authenticated user',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Current user',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/MeResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
        },
      },
    },
    '/users': {
      get: {
        tags: ['Users'],
        summary: 'List users (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'roleId', in: 'query', schema: { type: 'integer' } },
          { name: 'isActive', in: 'query', schema: { type: 'boolean' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: {
          '200': {
            description: 'Users retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserListResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
        },
      },
      post: {
        tags: ['Users'],
        summary: 'Create a user (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateUserRequest' } } },
        },
        responses: {
          '201': {
            description: 'User created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '409': { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/users/{id}': {
      get: {
        tags: ['Users'],
        summary: 'Get a user by id (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'User retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
        },
      },
      put: {
        tags: ['Users'],
        summary: 'Update a user (admin only)',
        description:
          'Role/branch/department combinations are validated against the TARGET role. ' +
          'Changing the role of the last active admin away from admin returns 409.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserRequest' } } },
        },
        responses: {
          '200': {
            description: 'User updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/users/{id}/status': {
      put: {
        tags: ['Users'],
        summary: 'Activate or deactivate a user (admin only)',
        description: 'Deactivating the last active admin returns 409.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserStatusRequest' } } },
        },
        responses: {
          '200': {
            description: 'User status updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/UserResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
        },
      },
    },
    '/branches': {
      get: {
        tags: ['Branches'],
        summary: 'List branches (public — no account required)',
        security: [{ bearerAuth: [] }, {}],
        responses: {
          '200': {
            description: 'Branches retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchListResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Branches'],
        summary: 'Create a branch (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBranchRequest' } } },
        },
        responses: {
          '201': {
            description: 'Branch created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/branches/{id}': {
      get: {
        tags: ['Branches'],
        summary: 'Get a branch by id (public — no account required)',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Branch retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['Branches'],
        summary: 'Update a branch (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateBranchRequest' } } },
        },
        responses: {
          '200': {
            description: 'Branch updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/departments': {
      get: {
        tags: ['Departments'],
        summary: 'List departments (public — no account required)',
        security: [{ bearerAuth: [] }, {}],
        responses: {
          '200': {
            description: 'Departments retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentListResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Departments'],
        summary: 'Create a department (admin only)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateDepartmentRequest' } } },
        },
        responses: {
          '201': {
            description: 'Department created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/departments/{id}': {
      get: {
        tags: ['Departments'],
        summary: 'Get a department by id (public — no account required)',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Department retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['Departments'],
        summary: 'Update a department (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateDepartmentRequest' } } },
        },
        responses: {
          '200': {
            description: 'Department updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/rooms': {
      get: {
        tags: ['Rooms'],
        summary: 'List rooms, optionally filtered by branch (admin/receptionist)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'branchId', in: 'query', schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Rooms retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RoomListResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Rooms'],
        summary: 'Create a room (admin only)',
        description:
          'roomNumber only needs to be unique within its branch (UNIQUE(branchId, roomNumber)). ' +
          'A nonexistent branchId returns 404, not 400.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateRoomRequest' } } },
        },
        responses: {
          '201': {
            description: 'Room created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RoomResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/rooms/{id}': {
      get: {
        tags: ['Rooms'],
        summary: 'Get a room by id (admin/receptionist)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Room retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RoomResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['Rooms'],
        summary: 'Update a room (admin only)',
        description:
          'Changing branchId to a nonexistent branch returns 404. ' +
          'The resulting (branchId, roomNumber) pair must stay unique, or 409 is returned.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateRoomRequest' } } },
        },
        responses: {
          '200': {
            description: 'Room updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/RoomResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/doctors': {
      get: {
        tags: ['Doctors'],
        summary: 'List doctors (public — no account required)',
        description:
          'Returns only users with the doctor role. Admins, receptionists, and patients are excluded. ' +
          'Open to anonymous callers so the patient portal can build a doctor picker before booking.',
        security: [{ bearerAuth: [] }, {}],
        responses: {
          '200': {
            description: 'Doctors retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorListResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Doctors'],
        summary: 'Create a doctor (admin only)',
        description: 'The server always assigns the doctor role; the request body cannot select a role.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateDoctorRequest' } } },
        },
        responses: {
          '201': {
            description: 'Doctor created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/doctors/{id}': {
      get: {
        tags: ['Doctors'],
        summary: 'Get a doctor by id (public — no account required)',
        description: 'Returns 404 if the id belongs to a non-doctor user, same as if it did not exist.',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Doctor retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['Doctors'],
        summary: 'Update a doctor (admin only)',
        description:
          'Cannot change role or username. branchId/departmentId may be reassigned to another existing ' +
          'branch/department, but not cleared — a nonexistent branch/department returns 404.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateDoctorRequest' } } },
        },
        responses: {
          '200': {
            description: 'Doctor updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/doctors/{id}/status': {
      put: {
        tags: ['Doctors'],
        summary: 'Activate or deactivate a doctor (admin only)',
        description:
          'Only flips isActive. Never deletes the user, blocks slots, cancels bookings, or touches schedules.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateUserStatusRequest' } } },
        },
        responses: {
          '200': {
            description: 'Doctor status updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/time-slots': {
      get: {
        tags: ['TimeSlots'],
        summary: 'List time slots (public — no account required)',
        description: 'Open to anonymous callers so the patient portal can browse availability before booking.',
        security: [{ bearerAuth: [] }, {}],
        parameters: [
          { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
          { name: 'roomId', in: 'query', schema: { type: 'integer' } },
          { name: 'appointmentDate', in: 'query', schema: { type: 'string', format: 'date' } },
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['available', 'booked', 'completed', 'blocked', 'cancelled'] },
          },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Time slots retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TimeSlotListResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['TimeSlots'],
        summary: 'Manually create exactly one time slot (admin/receptionist only)',
        description:
          'No auto-generation: one request creates exactly one time_slots row. Validates doctor exists, ' +
          'is a doctor, and is active; room exists; doctor and room share a branch; startTime < endTime; ' +
          'and no doctor/room overlap on the same date.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateTimeSlotRequest' } } },
        },
        responses: {
          '201': {
            description: 'Time slot created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TimeSlotResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/time-slots/{id}': {
      get: {
        tags: ['TimeSlots'],
        summary: 'Get a time slot by id (public — no account required)',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Time slot retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TimeSlotResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['TimeSlots'],
        summary: 'Update a time slot (admin/receptionist only)',
        description: 'Runs the same validations as creation against the resulting values.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdateTimeSlotRequest' } } },
        },
        responses: {
          '200': {
            description: 'Time slot updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TimeSlotResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
      delete: {
        tags: ['TimeSlots'],
        summary: 'Delete a time slot (admin/receptionist only)',
        description: 'Rejected with 409 if the slot already has a booking attached. Never cascades.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Time slot deleted' },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings': {
      get: {
        tags: ['Bookings'],
        summary: 'List bookings (patient: own only; doctor: own slots only; admin/receptionist: all)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'status',
            in: 'query',
            schema: {
              type: 'string',
              enum: ['pending_payment', 'confirmed', 'arrived', 'completed', 'no_show', 'cancelled'],
            },
          },
          { name: 'patientId', in: 'query', description: 'Ignored for patients (forced to their own id).', schema: { type: 'integer' } },
          {
            name: 'doctorId',
            in: 'query',
            description: 'For a doctor caller this narrows within their own slots, never widens beyond them.',
            schema: { type: 'integer' },
          },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'appointmentDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Bookings retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingListResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Bookings'],
        summary: 'Create a booking (patient for self; admin/receptionist on behalf of a patient; or anonymous guest)',
        description:
          'Concurrency-safe: locks the target slot row before re-checking its status inside a transaction, ' +
          'so two simultaneous requests for the same slot cannot both succeed. Sets the slot to "booked" and ' +
          'the new booking to "confirmed" (Phase 7 has no payment step, so pending_payment is skipped). ' +
          'No Authorization header is required — the public portal can call this directly with guestName/guestPhone.',
        security: [{ bearerAuth: [] }, {}],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateBookingRequest' } } },
        },
        responses: {
          '201': {
            description: 'Booking created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'The selected time slot is no longer available',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings/{id}': {
      get: {
        tags: ['Bookings'],
        summary: 'Get a booking by id',
        description:
          "A patient requesting another patient's booking, or a doctor requesting a booking on another " +
          'doctor\'s slot, receives 404, not 403.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Booking retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings/{id}/cancel': {
      put: {
        tags: ['Bookings'],
        summary: 'Cancel a booking (patient: own only; admin/receptionist: any)',
        description: 'Sets the booking to "cancelled" and its time slot back to "available", transactionally.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Booking cancelled',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'Booking is not in a cancellable state',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings/{id}/check-in': {
      put: {
        tags: ['Bookings'],
        summary: 'Check in a booking: confirmed → arrived (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Booking checked in',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'Booking is not in the "confirmed" state',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings/{id}/complete': {
      put: {
        tags: ['Bookings'],
        summary: 'Complete a booking: arrived → completed (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Booking completed',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'Booking is not in the "arrived" state',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/bookings/{id}/no-show': {
      put: {
        tags: ['Bookings'],
        summary: 'Mark a booking as no-show: confirmed → no_show (admin/receptionist only)',
        description: 'The booking record is kept, never deleted — used later for capacity-loss reporting.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Booking marked as no-show',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BookingResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'Booking is not in the "confirmed" state',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/payments': {
      get: {
        tags: ['Payments'],
        summary: 'List payments, optionally filtered by status/method (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'paymentStatus', in: 'query', schema: { type: 'string', enum: ['unpaid', 'paid', 'refunded'] } },
          { name: 'paymentMethod', in: 'query', schema: { type: 'string', enum: ['cash', 'card', 'bank_transfer', 'qr'] } },
        ],
        responses: {
          '200': {
            description: 'Payments retrieved',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    message: { type: 'string' },
                    data: { type: 'array', items: { $ref: '#/components/schemas/PaymentFull' } },
                  },
                },
              },
            },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
      post: {
        tags: ['Payments'],
        summary: 'Record a payment for a booking (admin/receptionist only)',
        description: 'One payment per booking (payments.bookingId is UNIQUE) — a second attempt returns 409.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreatePaymentRequest' } } },
        },
        responses: {
          '201': {
            description: 'Payment created',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PaymentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/payments/{id}': {
      get: {
        tags: ['Payments'],
        summary: 'Get a payment by id (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Payment retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PaymentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
      put: {
        tags: ['Payments'],
        summary: 'Update editable payment fields (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdatePaymentRequest' } } },
        },
        responses: {
          '200': {
            description: 'Payment updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PaymentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': {
            description: 'Payment is refunded and cannot be modified',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/payments/booking/{bookingId}': {
      get: {
        tags: ['Payments'],
        summary: 'Get the payment for a booking (admin/receptionist only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'bookingId', in: 'path', required: true, schema: { type: 'string' }, example: 'BK-000001' }],
        responses: {
          '200': {
            description: 'Payment retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PaymentResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/payments/{id}/status': {
      put: {
        tags: ['Payments'],
        summary: 'Change a payment status (admin/receptionist only)',
        description: 'Allowed transitions: unpaid → paid, paid → refunded.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/UpdatePaymentStatusRequest' } } },
        },
        responses: {
          '200': {
            description: 'Payment status updated',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/PaymentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '404': { $ref: '#/components/responses/NotFound' },
          '409': { $ref: '#/components/responses/Conflict' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/occupancy': {
      get: {
        tags: ['Reports'],
        summary: 'Slot occupancy report (admin only)',
        description: 'occupancyRate = occupied (booked+completed) / total slots matching the filters, × 100.',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Occupancy report',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/OccupancyReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/no-show': {
      get: {
        tags: ['Reports'],
        summary: 'No-show rate report (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'No-show report',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/NoShowReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/appointments/trend': {
      get: {
        tags: ['Reports'],
        summary: 'Appointment volume trend, grouped by period (admin only)',
        description: 'Grouped by the appointment date (time_slots.appointmentDate), not the booking creation date.',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'groupBy', in: 'query', schema: { type: 'string', enum: ['daily', 'weekly', 'monthly', 'yearly'], default: 'monthly' } },
          { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Appointment trend report',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/AppointmentTrendReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/appointments/status-summary': {
      get: {
        tags: ['Reports'],
        summary: 'Appointment count per status (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'doctorId', in: 'query', schema: { type: 'integer' } },
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Appointment status summary',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/StatusSummaryReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/doctors': {
      get: {
        tags: ['Reports'],
        summary: 'Per-doctor appointment statistics (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Doctor report',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
    '/reports/departments': {
      get: {
        tags: ['Reports'],
        summary: 'Per-department appointment/workload statistics (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [
          { name: 'departmentId', in: 'query', schema: { type: 'integer' } },
          { name: 'fromDate', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'toDate', in: 'query', schema: { type: 'string', format: 'date' } },
        ],
        responses: {
          '200': {
            description: 'Department report',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentReportResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
          '500': { description: 'Unexpected server error' },
        },
      },
    },
  },
};
