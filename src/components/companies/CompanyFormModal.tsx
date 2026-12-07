import React, { useState, useEffect } from 'react';
import {
  Modal,
  Button,
  Input,
  Select,
  Row,
  Col,
  message,
} from 'antd';
import { Building2, Save, RotateCcw, Search } from 'lucide-react';
import { Alert } from 'antd';
import { Company, Employee, CompanyTier, Lead } from '../../types/crm';
import { companyService } from '../../services/companyService';
import { leadService } from '../../services/leadService';

interface CompanyFormModalProps {
  open: boolean;
  onClose: () => void;
  companyToEdit?: Company | null;
  onSuccess: (company: Company) => void;
}

export const CompanyFormModal: React.FC<CompanyFormModalProps> = ({
  open,
  onClose,
  companyToEdit,
  onSuccess,
}) => {
  const isEdit = Boolean(companyToEdit);

  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('Trading & Distribution');
  const [crNumber, setCrNumber] = useState('');
  const [tier, setTier] = useState<CompanyTier>('SMB');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('Doha');
  const [address, setAddress] = useState('');
  const [accountManagerId, setAccountManagerId] = useState<string | undefined>(undefined);
  const [description, setDescription] = useState('');
  const [originLeadId, setOriginLeadId] = useState<string | undefined>(undefined);
  const [selectedExistingId, setSelectedExistingId] = useState<string | undefined>(undefined);
  const [submitting, setSubmitting] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [existingCompanies, setExistingCompanies] = useState<Company[]>([]);

  useEffect(() => {
    if (open) {
      Promise.all([
        leadService.getEmployees().catch(() => []),
        leadService.getLeads().catch(() => []),
        companyService.getCompanies({ limit: 100 }).catch(() => ({ companies: [] })),
      ]).then(([emps, leadList, compRes]) => {
        if (emps && emps.length > 0) setEmployees(emps);
        setLeads(leadList || []);
        setExistingCompanies(compRes.companies || []);
      });

      if (companyToEdit) {
        setName(companyToEdit.name || '');
        setIndustry(companyToEdit.industry || 'Trading & Distribution');
        setCrNumber(companyToEdit.crNumber || '');
        setTier(companyToEdit.tier || 'SMB');
        setPhone(companyToEdit.phone || '');
        setEmail(companyToEdit.email || '');
        setWebsite(companyToEdit.website || '');
        setCity(companyToEdit.city || 'Doha');
        setAddress(companyToEdit.address || '');
        setAccountManagerId(companyToEdit.accountManagerId || undefined);
        setDescription(companyToEdit.description || '');
        setOriginLeadId(companyToEdit.originLeadId || undefined);
        setSelectedExistingId(undefined);
      } else {
        setName('');
        setIndustry('Trading & Distribution');
        setCrNumber('');
        setTier('SMB');
        setPhone('');
        setEmail('');
        setWebsite('');
        setCity('Doha');
        setAddress('');
        setAccountManagerId(undefined);
        setDescription('');
        setOriginLeadId(undefined);
        setSelectedExistingId(undefined);
      }
    }
  }, [open, companyToEdit]);

  const handleSelectLeadRef = (leadId?: string) => {
    setOriginLeadId(leadId || undefined);
    if (!leadId) return;
    const found = leads.find((l) => l.id === leadId);
    if (!found) return;

    setName(found.company || '');
    if (found.phone) setPhone(found.phone);
    if (found.email) setEmail(found.email);
    if (found.assignedEmployeeId) setAccountManagerId(found.assignedEmployeeId);
    if (found.requirement && !description) {
      setDescription(`Linked from ${found.leadNumber} (${found.customerName}): ${found.requirement}`);
    }
    const dup = existingCompanies.find(
      (c) => c.name.trim().toLowerCase() === (found.company || '').trim().toLowerCase()
    );
    if (dup) {
      setSelectedExistingId(dup.id);
      message.warning(`Note: '${dup.name}' is already registered as ${dup.companyNumber}.`);
    } else {
      setSelectedExistingId(undefined);
    }
  };

  const handleSelectExistingCompany = (compId?: string) => {
    setSelectedExistingId(compId || undefined);
    if (!compId) return;
    const found = existingCompanies.find((c) => c.id === compId);
    if (!found) return;
    if (!isEdit) {
      setName(found.name || '');
      if (found.industry) setIndustry(found.industry);
      if (found.crNumber) setCrNumber(found.crNumber);
      if (found.tier) setTier(found.tier);
      if (found.phone) setPhone(found.phone);
      if (found.email) setEmail(found.email);
      if (found.website) setWebsite(found.website);
      if (found.city) setCity(found.city);
      if (found.address) setAddress(found.address);
      if (found.accountManagerId) setAccountManagerId(found.accountManagerId);
      if (found.description) setDescription(found.description);
    }
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      message.error('Company name is required');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Partial<Company> = {
        name: name.trim(),
        industry,
        crNumber: crNumber.trim() || undefined,
        tier,
        phone: phone.trim() || undefined,
        email: email.trim() || undefined,
        website: website.trim() || undefined,
        city: city.trim() || 'Doha',
        country: 'Qatar',
        address: address.trim() || undefined,
        accountManagerId: accountManagerId || undefined,
        description: description.trim() || undefined,
        originLeadId: originLeadId || undefined,
      };

      let result: Company;
      if (isEdit && companyToEdit) {
        result = await companyService.updateCompany(companyToEdit.id, payload);
        message.success(`Company '${result.name}' updated successfully!`);
      } else {
        result = await companyService.createCompany(payload);
        message.success(`Company '${result.name}' created (${result.companyNumber})!`);
      }

      onSuccess(result);
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save company account';
      message.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Building2 size={18} color="var(--crm-brand)" />
          <span>{isEdit ? `Edit Company: ${companyToEdit?.name}` : 'Register Corporate Account'}</span>
        </div>
      }
      footer={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Button
            type="text"
            icon={<RotateCcw size={14} />}
            onClick={() => {
              setName('');
              setCrNumber('');
              setPhone('');
              setEmail('');
              setWebsite('');
              setAddress('');
              setDescription('');
              setOriginLeadId(undefined);
              setSelectedExistingId(undefined);
            }}
            disabled={submitting}
          >
            Clear
          </Button>

          <div style={{ display: 'flex', gap: 8 }}>
            <Button onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="primary"
              icon={<Save size={14} />}
              loading={submitting}
              onClick={handleSubmit}
              style={{ fontWeight: 600 }}
            >
              {isEdit ? 'Save Changes' : 'Create Company'}
            </Button>
          </div>
        </div>
      }
      width={680}
    >
      <div style={{ padding: '8px 0' }}>
        {/* Extra Search & Select Panel: Lead ID & Company Name */}
        <div
          style={{
            background: 'var(--crm-surface-subtle)',
            border: '1px solid var(--crm-border)',
            borderRadius: 8,
            padding: '10px 12px',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.04em',
              color: 'var(--crm-brand)',
              marginBottom: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <Search size={13} />
            Search &amp; Select Reference (Lead ID / Company Name)
          </div>
          <Row gutter={12}>
            <Col span={12}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                Search by Lead ID (Auto-Fill &amp; Link)
              </label>
              <Select
                showSearch
                allowClear
                style={{ width: '100%' }}
                placeholder="Search LEAD-##### or Lead Company..."
                optionFilterProp="label"
                value={originLeadId}
                onChange={(val) => handleSelectLeadRef(val)}
                options={leads.map((l) => ({
                  value: l.id,
                  label: `${l.leadNumber} • ${l.company} (${l.customerName})`,
                }))}
              />
            </Col>
            <Col span={12}>
              <label style={{ display: 'block', fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                Search Existing Company Name (Directory Check)
              </label>
              <Select
                showSearch
                allowClear
                style={{ width: '100%' }}
                placeholder="Search Company Name or ACC-#####..."
                optionFilterProp="label"
                value={selectedExistingId}
                onChange={(val) => handleSelectExistingCompany(val)}
                options={existingCompanies.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.companyNumber})`,
                }))}
              />
            </Col>
          </Row>
          {selectedExistingId && !isEdit && (
            <Alert
              type="warning"
              showIcon
              style={{ marginTop: 8, padding: '4px 10px', fontSize: 12 }}
              message="Existing account selected — change Company Legal Name below if creating a subsidiary/branch, or edit from the Accounts table."
            />
          )}
        </div>

        <Row gutter={16}>
          <Col span={16}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Company Legal Name *
              </label>
              <Input
                placeholder="e.g. Al-Thani Trading & Contracting W.L.L"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          </Col>

          <Col span={8}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                CR Number (Optional)
              </label>
              <Input
                placeholder="e.g. CR-123456"
                value={crNumber}
                onChange={(e) => setCrNumber(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Industry Sector
              </label>
              <Select
                value={industry}
                onChange={setIndustry}
                style={{ width: '100%' }}
                options={[
                  { value: 'Trading & Distribution', label: 'Trading & Distribution' },
                  { value: 'Construction & Contracting', label: 'Construction & Contracting' },
                  { value: 'Hospitality', label: 'Hospitality & Tourism' },
                  { value: 'Oil & Gas', label: 'Oil & Gas / Energy' },
                  { value: 'Healthcare', label: 'Healthcare & Pharma' },
                  { value: 'Financial Services', label: 'Financial Services' },
                  { value: 'Retail & POS', label: 'Retail & POS' },
                  { value: 'Information Technology', label: 'Information Technology' },
                  { value: 'Other', label: 'Other' },
                ]}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Account Tier
              </label>
              <Select
                value={tier}
                onChange={setTier}
                style={{ width: '100%' }}
                options={[
                  { value: 'Enterprise', label: 'Enterprise VIP (High Value)' },
                  { value: 'Mid-Market', label: 'Mid-Market (Commercial)' },
                  { value: 'SMB', label: 'SMB (Small / Single Site)' },
                ]}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                General Phone
              </label>
              <Input
                placeholder="+974 4400 0000"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Corporate Email
              </label>
              <Input
                type="email"
                placeholder="info@company.qa"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Website
              </label>
              <Input
                placeholder="https://company.qa"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>
          </Col>

          <Col span={12}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                City (Qatar Municipality)
              </label>
              <Input
                placeholder="Doha, Lusail, Al Wakrah..."
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Street Address / Zone / Building
              </label>
              <Input
                placeholder="Building 14, Street 902, Zone 61, West Bay, Doha"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Account Manager (Assigned Sales Executive)
              </label>
              <Select
                showSearch
                optionFilterProp="label"
                placeholder="Select Account Manager"
                value={accountManagerId}
                onChange={setAccountManagerId}
                allowClear
                style={{ width: '100%' }}
                options={employees.map((e) => ({
                  label: `${e.name} (${e.team})`,
                  value: e.id,
                }))}
              />
            </div>
          </Col>

          <Col span={24}>
            <div style={{ marginBottom: 4 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, marginBottom: 4 }}>
                Company Overview & Notes
              </label>
              <Input.TextArea
                rows={3}
                placeholder="Client business background, core operations, subsidiaries..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
          </Col>
        </Row>
      </div>
    </Modal>
  );
};
