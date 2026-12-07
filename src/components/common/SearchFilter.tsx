import React, { useState, useEffect } from 'react';
import { Input, Select, Button } from 'antd';
import { Search, RotateCcw } from 'lucide-react';
import { LeadStatus, LeadSource, Priority, Employee } from '../../types/crm';
import { MOCK_EMPLOYEES } from '../../fixtures/mockData';
import { leadService } from '../../services/leadService';

interface SearchFilterProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedStatuses: LeadStatus[];
  onStatusChange: (statuses: LeadStatus[]) => void;
  selectedSources: LeadSource[];
  onSourceChange: (sources: LeadSource[]) => void;
  selectedPriorities: Priority[];
  onPriorityChange: (priorities: Priority[]) => void;
  selectedEmployee: string | undefined;
  onEmployeeChange: (empId: string | undefined) => void;
  onResetFilters: () => void;
  activeFilterCount: number;
}

const STATUS_OPTIONS: { label: string; value: LeadStatus }[] = [
  { label: 'New Lead', value: 'New' },
  { label: 'Contacted', value: 'Contacted' },
  { label: 'In Discussion', value: 'In Discussion' },
  { label: 'Proposal Sent', value: 'Proposal Sent' },
  { label: 'Negotiation', value: 'Negotiation' },
  { label: 'Won', value: 'Won' },
  { label: 'Lost', value: 'Lost' },
];

const SOURCE_OPTIONS: { label: string; value: LeadSource }[] = [
  { label: 'Website Inbound', value: 'Website Inbound' },
  { label: 'Referral', value: 'Referral' },
  { label: 'WhatsApp Business', value: 'WhatsApp Business' },
  { label: 'Exhibition / Event', value: 'Exhibition / Event' },
  { label: 'Cold Outreach', value: 'Cold Outreach' },
  { label: 'Partner', value: 'Partner' },
  { label: 'Google Search', value: 'Google Search' },
];

const PRIORITY_OPTIONS: { label: string; value: Priority }[] = [
  { label: 'High Priority', value: 'High' },
  { label: 'Medium Priority', value: 'Medium' },
  { label: 'Low Priority', value: 'Low' },
];

export const SearchFilter: React.FC<SearchFilterProps> = ({
  search,
  onSearchChange,
  selectedStatuses,
  onStatusChange,
  selectedSources,
  onSourceChange,
  selectedPriorities,
  onPriorityChange,
  selectedEmployee,
  onEmployeeChange,
  onResetFilters,
  activeFilterCount,
}) => {
  const [employees, setEmployees] = useState<Employee[]>(MOCK_EMPLOYEES);

  useEffect(() => {
    leadService
      .getEmployees()
      .then((data) => {
        if (data && data.length > 0) setEmployees(data);
      })
      .catch(() => {});
  }, []);
  return (
    <div
      className="crm-glass-card"
      style={{
        padding: '14px 18px',
        marginBottom: 16,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 12,
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      {/* Search Input */}
      <div style={{ flex: '1 1 240px', minWidth: 220 }}>
        <Input
          placeholder="Search leads by ID, name, company, email, phone..."
          prefix={<Search size={15} color="var(--crm-text-muted)" />}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          allowClear
          style={{ width: '100%' }}
        />
      </div>

      {/* Multi-Select Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        <Select
          mode="multiple"
          placeholder="Filter Status"
          value={selectedStatuses}
          onChange={onStatusChange}
          options={STATUS_OPTIONS}
          maxTagCount="responsive"
          style={{ minWidth: 150 }}
          allowClear
        />

        <Select
          mode="multiple"
          placeholder="Filter Source"
          value={selectedSources}
          onChange={onSourceChange}
          options={SOURCE_OPTIONS}
          maxTagCount="responsive"
          style={{ minWidth: 150 }}
          allowClear
        />

        <Select
          mode="multiple"
          placeholder="Priority"
          value={selectedPriorities}
          onChange={onPriorityChange}
          options={PRIORITY_OPTIONS}
          maxTagCount={1}
          style={{ minWidth: 120 }}
          allowClear
        />

        <Select
          placeholder="Assigned Rep"
          value={selectedEmployee}
          onChange={onEmployeeChange}
          allowClear
          style={{ minWidth: 150 }}
          options={employees.map((e) => ({
            label: e.name,
            value: e.id,
          }))}
        />

        {activeFilterCount > 0 && (
          <Button
            type="text"
            icon={<RotateCcw size={14} />}
            onClick={onResetFilters}
            style={{ fontSize: 12, color: 'var(--crm-text-muted)' }}
          >
            Reset ({activeFilterCount})
          </Button>
        )}
      </div>
    </div>
  );
};
