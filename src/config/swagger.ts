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
    { name: 'Rooms', description: 'Rooms, scoped to a branch (admin only)' },
    { name: 'Doctors', description: 'Doctor management — users with the doctor role (admin only)' },
    {
      name: 'TimeSlots',
      description:
        'Manually created appointment slots. Reads: any authenticated role. ' +
        'Writes: admin/receptionist only. No auto-generation — one request creates exactly one slot.',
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
          room: {
            type: 'object',
            properties: {
              id: { type: 'integer', example: 1 },
              roomNumber: { type: 'string', example: 'Room 101' },
              branchId: { type: 'integer', example: 1 },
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
        summary: 'List branches (admin only)',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Branches retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchListResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'Get a branch by id (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Branch retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/BranchResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'List departments (admin only)',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Departments retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentListResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'Get a department by id (admin only)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Department retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DepartmentResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'List rooms, optionally filtered by branch (admin only)',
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
        summary: 'Get a room by id (admin only)',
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
        summary: 'List doctors (admin only)',
        description: 'Returns only users with the doctor role. Admins, receptionists, and patients are excluded.',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Doctors retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorListResponse' } } },
          },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'Get a doctor by id (admin only)',
        description: 'Returns 404 if the id belongs to a non-doctor user, same as if it did not exist.',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Doctor retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/DoctorResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
          '403': { $ref: '#/components/responses/Forbidden' },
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
        summary: 'List time slots (any authenticated role)',
        security: [{ bearerAuth: [] }],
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
          '401': { $ref: '#/components/responses/Unauthorized' },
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
        summary: 'Get a time slot by id (any authenticated role)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': {
            description: 'Time slot retrieved',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/TimeSlotResponse' } } },
          },
          '400': { $ref: '#/components/responses/BadRequest' },
          '401': { $ref: '#/components/responses/Unauthorized' },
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
  },
};
