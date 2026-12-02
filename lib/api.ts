// API Configuration
// Default to deployed API Gateway URL; can be overridden via NEXT_PUBLIC_API_URL
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://ztuoww4gvd.execute-api.ap-south-1.amazonaws.com/prod/api';

export interface AddWorkerPayload {
  // Basic Information
  emp_id?: string;
  title?: string;
  name: string;
  gender?: string;
  date_of_birth?: string;
  date_of_joining?: string;
  
  // Contact Information
  phone: string;
  email?: string;
  emergency_contact_number?: string;
  emrcy_p_nm?: string;
  resp?: string;
  emrcy_con_no?: string;

  // Work Information
  designation: string;
  designation_other?: string;
  department?: string;
  department_other?: string;
  work_location?: string;
  work_location_other?: string;
  floor?: string;
  floor_other?: string;
  
  // Government IDs
  aadhaar: string;
  pan?: string;
  uan_number?: string;
  esi_number?: string;
  
  // Address Information
  address?: string;
  currently_staying_type?: string;
  permanent_address?: string;
  rental_address?: string;
  pin_code?: string;

  // Banking Information
  bank_name?: string;
  bank_ac?: string;
  ifsc_code?: string;

  // Additional Information
  aprn_size?: string;
  aprn_allocation_status?: string;
  apron_locker_no?: string;
  ftwr_size?: string;
  ftwr_allocation_status?: string;
  mdcl?: string;
  vaccination?: string;
  remark?: string;

  // Contractor Information
  contractor_id: string;
  contractor_name: string;
  
  // Document Uploads
  passport_photo: File;
  aadhaar_photo: File;
  pan_photo?: File;
}

export interface WorkerResponse {
  success: boolean;
  message: string;
  worker_id?: number;
}

/**
 * Add new worker to the system
 * Sends multipart/form-data to Python FastAPI backend
 */
export async function addWorker(payload: AddWorkerPayload): Promise<WorkerResponse> {
  const formData = new FormData();
  
  // Add all text fields
  if (payload.emp_id) formData.append('emp_id', payload.emp_id);
  if (payload.title) formData.append('title', payload.title);
  formData.append('name', payload.name);
  if (payload.gender) formData.append('gender', payload.gender);
  if (payload.date_of_birth) formData.append('date_of_birth', payload.date_of_birth);
  if (payload.date_of_joining) formData.append('date_of_joining', payload.date_of_joining);
  
  formData.append('phone', payload.phone);
  if (payload.email) formData.append('email', payload.email);
  if (payload.emergency_contact_number) formData.append('emergency_contact_number', payload.emergency_contact_number);
  if (payload.emrcy_p_nm) formData.append('emrcy_p_nm', payload.emrcy_p_nm);
  if (payload.resp) formData.append('resp', payload.resp);
  if (payload.emrcy_con_no) formData.append('emrcy_con_no', payload.emrcy_con_no);

  formData.append('designation', payload.designation);
  if (payload.designation_other) formData.append('designation_other', payload.designation_other);
  if (payload.department) formData.append('department', payload.department);
  if (payload.department_other) formData.append('department_other', payload.department_other);
  if (payload.work_location) formData.append('work_location', payload.work_location);
  if (payload.work_location_other) formData.append('work_location_other', payload.work_location_other);
  if (payload.floor) formData.append('floor', payload.floor);
  if (payload.floor_other) formData.append('floor_other', payload.floor_other);
  
  formData.append('aadhaar', payload.aadhaar);
  if (payload.pan) formData.append('pan', payload.pan);
  if (payload.uan_number) formData.append('uan_number', payload.uan_number);
  if (payload.esi_number) formData.append('esi_number', payload.esi_number);
  
  if (payload.address) formData.append('address', payload.address);
  if (payload.currently_staying_type) formData.append('currently_staying_type', payload.currently_staying_type);
  if (payload.permanent_address) formData.append('permanent_address', payload.permanent_address);
  if (payload.rental_address) formData.append('rental_address', payload.rental_address);
  if (payload.pin_code) formData.append('pin_code', payload.pin_code);

  if (payload.bank_name) formData.append('bank_name', payload.bank_name);
  if (payload.bank_ac) formData.append('bank_ac', payload.bank_ac);
  if (payload.ifsc_code) formData.append('ifsc_code', payload.ifsc_code);

  if (payload.aprn_size) formData.append('aprn_size', payload.aprn_size);
  if (payload.aprn_allocation_status) formData.append('aprn_allocation_status', payload.aprn_allocation_status);
  if (payload.apron_locker_no) formData.append('apron_locker_no', payload.apron_locker_no);
  if (payload.ftwr_size) formData.append('ftwr_size', payload.ftwr_size);
  if (payload.ftwr_allocation_status) formData.append('ftwr_allocation_status', payload.ftwr_allocation_status);
  if (payload.mdcl) formData.append('mdcl', payload.mdcl);
  if (payload.vaccination) formData.append('vaccination', payload.vaccination);
  if (payload.remark) formData.append('remark', payload.remark);

  formData.append('contractor_id', payload.contractor_id);
  formData.append('contractor_name', payload.contractor_name);
  
  // Add file uploads
  formData.append('passport_photo', payload.passport_photo);
  formData.append('aadhaar_photo', payload.aadhaar_photo);
  if (payload.pan_photo) formData.append('pan_photo', payload.pan_photo);
  
  try {
    const response = await fetch(`${API_BASE_URL}/workers`, {
      method: 'POST',
      body: formData,
      // Don't set Content-Type header - browser will set it with boundary
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: 'Unknown error occurred' }));
      // The API gateway answers with { message } rather than FastAPI's { detail },
      // so reading only "detail" hid its errors behind a generic message.
      const errorMessage = error.detail || error.message || 'Failed to add worker';

      // Throw with specific error messages
      if (response.status === 413) {
        throw new Error('The photos are too large to upload together. Please use smaller images.');
      } else if (response.status === 400) {
        throw new Error(errorMessage);
      } else if (response.status === 403) {
        throw new Error('Permission denied. Check AWS credentials.');
      } else if (response.status === 503) {
        throw new Error('Service temporarily unavailable. Please try again.');
      } else {
        throw new Error(errorMessage);
      }
    }
    
    return await response.json();
  } catch (error: any) {
    console.error('Add worker error:', error);
    // Re-throw with user-friendly message
    if (error.message) {
      throw error;
    }
    throw new Error('Network error. Please check your connection and try again.');
  }
}

/**
 * Get all workers with optional filtering
 */
export async function getWorkers(params?: {
  contractor_id?: string;
  status?: 'pending' | 'approved' | 'rejected';
}): Promise<any[]> {
  const searchParams = new URLSearchParams();
  if (params?.contractor_id) searchParams.append('contractor_id', params.contractor_id);
  if (params?.status) searchParams.append('status', params.status);
  
  const url = `${API_BASE_URL}/workers${searchParams.toString() ? `?${searchParams}` : ''}`;
  
  try {
    console.log("🔍 Fetching workers from URL:", url)
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error('Failed to fetch workers');
    }
    
    const data = await response.json();
    console.log("🔍 Raw API response:", data)
    return data;
  } catch (error) {
    console.error('Get workers error:', error);
    throw error;
  }
}

/**
 * Approve or reject a worker
 */
export async function approveWorker(data: {
  worker_id: number;
  approved: boolean;
  approved_by: string;
  rejection_reason?: string;
}): Promise<WorkerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/approve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to update worker status');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Approve worker error:', error);
    throw error;
  }
}

/**
 * Get single worker by ID
 */
export async function getWorkerById(workerId: number): Promise<any> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/${workerId}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch worker');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Get worker error:', error);
    throw error;
  }
}

/**
 * Update worker information
 */
export async function updateWorker(workerId: number, payload: Partial<AddWorkerPayload>): Promise<WorkerResponse> {
  const formData = new FormData();

  const fileFields = ['passport_photo', 'aadhaar_photo', 'pan_photo'] as const;

  // Append every field the caller provided. This iterates the payload rather
  // than listing each field by hand: the previous hand-maintained list had
  // drifted out of sync with AddWorkerPayload and silently dropped 12 fields
  // (banking, emergency-contact details, apron/footwear, mdcl, remark) while
  // still reporting success.
  for (const [key, value] of Object.entries(payload)) {
    if (value === undefined || value === null) continue;
    if ((fileFields as readonly string[]).includes(key)) continue;
    formData.append(key, value as string);
  }

  // Files are only sent when a replacement was actually selected
  for (const key of fileFields) {
    const file = payload[key];
    if (file) formData.append(key, file);
  }

  try {
    const response = await fetch(`${API_BASE_URL}/workers/${workerId}`, {
      method: 'PUT',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (response.status === 413) {
        throw new Error('The photos are too large to upload together. Please use smaller images.');
      }
      throw new Error(error.detail || error.message || 'Failed to update worker');
    }

    return await response.json();
  } catch (error) {
    console.error('Update worker error:', error);
    throw error;
  }
}

/**
 * Mark worker as exited
 */
export async function exitWorker(workerId: number, resignedDate: string): Promise<WorkerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/${workerId}/exit`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resigned_date: resignedDate }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to exit worker');
    }

    return await response.json();
  } catch (error) {
    console.error('Exit worker error:', error);
    throw error;
  }
}

/**
 * Retain an exited worker (sends for HR re-approval)
 */
export async function retainWorker(workerId: number): Promise<WorkerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/${workerId}/retain`, {
      method: 'PUT',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to retain worker');
    }

    return await response.json();
  } catch (error) {
    console.error('Retain worker error:', error);
    throw error;
  }
}

/**
 * Delete worker
 */
export async function deleteWorker(workerId: number): Promise<WorkerResponse> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/${workerId}`, {
      method: 'DELETE',
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.detail || 'Failed to delete worker');
    }
    
    return await response.json();
  } catch (error) {
    console.error('Delete worker error:', error);
    throw error;
  }
}

/**
 * Get next employee number for contractor
 */
export async function getNextEmpId(contractorId: string): Promise<string> {
  try {
    const response = await fetch(`${API_BASE_URL}/workers/next-emp-id/${contractorId}`);
    
    if (!response.ok) {
      throw new Error('Failed to fetch next employee ID');
    }
    
    const data = await response.json();
    return data.next_emp_id;
  } catch (error) {
    console.error('Get next emp id error:', error);
    throw error;
  }
}

