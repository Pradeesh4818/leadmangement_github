import { z } from 'zod';

export const leadFormSchema = z.object({
  firstName: z.string().min(2, 'First name must be at least 2 characters'),
  lastName: z.string().optional().default(''),
  email: z.string().email('Please enter a valid email address').or(z.literal('')),
  phone: z
    .string()
    .min(7, 'Mobile number must be at least 7 digits')
    .regex(/^[+0-9\s-]{7,20}$/, 'Please enter a valid phone number format (e.g. +974 5512 8890)'),
  company: z.string().min(2, 'Company name is required'),
  leadSource: z.enum([
    'Website Inbound',
    'Referral',
    'WhatsApp Business',
    'Exhibition / Event',
    'Cold Outreach',
    'Partner',
    'Google Search',
  ]),
  requirement: z.string().min(3, 'Please describe customer requirement'),
  productService: z.string().min(2, 'Product or service is required'),
  expectedValue: z.number().min(0, 'Expected value must be 0 or positive'),
  priority: z.enum(['High', 'Medium', 'Low']),
  leadStatus: z.enum([
    'New',
    'Contacted',
    'In Discussion',
    'Proposal Sent',
    'Negotiation',
    'Won',
    'Lost',
  ]),
  pipelineStage: z.enum([
    'Prospecting',
    'Qualification',
    'Needs Analysis',
    'Proposal/Quote',
    'Negotiation/Review',
    'Closed Won',
    'Closed Lost',
  ]),
  assignedEmployeeId: z.string().nullable().optional(),
  nextFollowUpDate: z.string().min(1, 'Next follow-up date is required'),
  description: z.string().optional().default(''),
});

export type LeadFormData = z.infer<typeof leadFormSchema>;
