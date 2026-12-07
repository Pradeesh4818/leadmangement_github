import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Row,
  Col,
  Button,
  Table,
  Card,
  Alert,
  message,
  Space,
} from 'antd';
import { Plus, Trash2, Calculator, ShieldAlert, FileText } from 'lucide-react';
import dayjs from 'dayjs';
import { Quotation, QuotationLineItem, Company, Contact, Deal } from '../../types/crm';
import { quotationService } from '../../services/quotationService';
import { companyService } from '../../services/companyService';
import { contactService } from '../../services/contactService';
import { dealService } from '../../services/dealService';

const { TextArea } = Input;
const { Option } = Select;

interface QuotationFormModalProps {
  open: boolean;
  onClose: () => void;
  quotationToEdit?: Quotation | null;
  isRevisionMode?: boolean;
  defaultCompanyId?: string;
  defaultDealId?: string;
  defaultContactId?: string;
  onSuccess: (savedQuotation: Quotation) => void;
}

export const QuotationFormModal: React.FC<QuotationFormModalProps> = ({
  open,
  onClose,
  quotationToEdit,
  isRevisionMode = false,
  defaultCompanyId,
  defaultDealId,
  defaultContactId,
  onSuccess,
}) => {
  const [form] = Form.useForm();
  const [submitting, setSubmitting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);

  // Line items state
  const [items, setItems] = useState<QuotationLineItem[]>([
    {
      id: '1',
      itemDescription: '',
      productCode: '',
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      taxPercent: 0,
      lineSubtotal: 0,
      lineDiscount: 0,
      lineTaxable: 0,
      lineTax: 0,
      lineTotal: 0,
    },
  ]);

  // Financial summary state
  const [subtotal, setSubtotal] = useState<number>(0);
  const [totalDiscount, setTotalDiscount] = useState<number>(0);
  const [taxableAmount, setTaxableAmount] = useState<number>(0);
  const [totalTax, setTotalTax] = useState<number>(0);
  const [grandTotal, setGrandTotal] = useState<number>(0);
  const [effectiveDiscountPercent, setEffectiveDiscountPercent] = useState<number>(0);

  // Recalculate line items & totals
  const recalculateTotals = (currentItems: QuotationLineItem[]) => {
    let sumSubtotal = 0;
    let sumDiscount = 0;
    let sumTax = 0;

    const recalculated = currentItems.map((item) => {
      const qty = Number(item.quantity) || 1;
      const price = Number(item.unitPrice) || 0;
      const disc = Number(item.discountPercent) || 0;
      const tax = Number(item.taxPercent) || 0;

      const lineSubtotal = Math.round(qty * price * 100) / 100;
      const lineDiscount = Math.round(lineSubtotal * (disc / 100) * 100) / 100;
      const lineTaxable = Math.round((lineSubtotal - lineDiscount) * 100) / 100;
      const lineTax = Math.round(lineTaxable * (tax / 100) * 100) / 100;
      const lineTotal = Math.round((lineTaxable + lineTax) * 100) / 100;

      sumSubtotal += lineSubtotal;
      sumDiscount += lineDiscount;
      sumTax += lineTax;

      return {
        ...item,
        lineSubtotal,
        lineDiscount,
        lineTaxable,
        lineTax,
        lineTotal,
      };
    });

    const roundedSubtotal = Math.round(sumSubtotal * 100) / 100;
    const roundedDiscount = Math.round(sumDiscount * 100) / 100;
    const roundedTaxable = Math.round((roundedSubtotal - roundedDiscount) * 100) / 100;
    const roundedTax = Math.round(sumTax * 100) / 100;
    const roundedGrandTotal = Math.round((roundedTaxable + roundedTax) * 100) / 100;
    const effectiveDisc =
      roundedSubtotal > 0
        ? Math.round((roundedDiscount / roundedSubtotal) * 10000) / 100
        : 0;

    setItems(recalculated);
    setSubtotal(roundedSubtotal);
    setTotalDiscount(roundedDiscount);
    setTaxableAmount(roundedTaxable);
    setTotalTax(roundedTax);
    setGrandTotal(roundedGrandTotal);
    setEffectiveDiscountPercent(effectiveDisc);
  };

  useEffect(() => {
    if (open) {
      loadDependencies();
      if (quotationToEdit) {
        form.setFieldsValue({
          title: isRevisionMode
            ? `${quotationToEdit.title} (Rev v${quotationToEdit.version + 1})`
            : quotationToEdit.title,
          company: quotationToEdit.companyId || (quotationToEdit.company as any)?._id || quotationToEdit.company,
          deal: quotationToEdit.dealId || (quotationToEdit.deal as any)?._id || quotationToEdit.deal,
          contact: quotationToEdit.contactId || (quotationToEdit.contact as any)?._id || quotationToEdit.contact,
          validUntil: quotationToEdit.validUntil ? dayjs(quotationToEdit.validUntil) : dayjs().add(30, 'day'),
          currency: quotationToEdit.currency || 'QAR',
          termsAndConditions: quotationToEdit.termsAndConditions,
          notes: quotationToEdit.notes,
        });

        if (quotationToEdit.items && quotationToEdit.items.length > 0) {
          recalculateTotals(quotationToEdit.items);
        }
      } else {
        form.resetFields();
        form.setFieldsValue({
          currency: 'QAR',
          validUntil: dayjs().add(30, 'day'),
          company: defaultCompanyId,
          deal: defaultDealId,
          contact: defaultContactId,
          termsAndConditions:
            'Payment terms: 30 days net from invoice date. Quotation valid for 30 calendar days from issue date.',
        });
        const initialItems: QuotationLineItem[] = [
          {
            id: '1',
            itemDescription: '',
            productCode: '',
            quantity: 1,
            unitPrice: 0,
            discountPercent: 0,
            taxPercent: 0,
            lineSubtotal: 0,
            lineDiscount: 0,
            lineTaxable: 0,
            lineTax: 0,
            lineTotal: 0,
          },
        ];
        recalculateTotals(initialItems);
      }
    }
  }, [open, quotationToEdit, isRevisionMode, defaultCompanyId, defaultDealId, defaultContactId]);

  const loadDependencies = async () => {
    try {
      const [compRes, dealRes, contRes] = await Promise.all([
        companyService.getCompanies({ limit: 100 }),
        dealService.getDeals({ limit: 100 }),
        contactService.getContacts({ limit: 100 }),
      ]);
      setCompanies(compRes.companies || []);
      setDeals(dealRes.deals || []);
      setContacts(contRes.contacts || []);
    } catch (err) {
      console.error('Failed to load dependencies for quotation form:', err);
    }
  };

  const handleAddItem = () => {
    const newItem: QuotationLineItem = {
      id: Date.now().toString(),
      itemDescription: '',
      productCode: '',
      quantity: 1,
      unitPrice: 0,
      discountPercent: 0,
      taxPercent: 0,
      lineSubtotal: 0,
      lineDiscount: 0,
      lineTaxable: 0,
      lineTax: 0,
      lineTotal: 0,
    };
    recalculateTotals([...items, newItem]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) {
      message.warning('At least one product/service line item is required.');
      return;
    }
    const updated = items.filter((_, i) => i !== index);
    recalculateTotals(updated);
  };

  const handleItemFieldChange = (index: number, field: keyof QuotationLineItem, value: any) => {
    const updated = [...items];
    updated[index] = { ...updated[index], [field]: value };
    recalculateTotals(updated);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();

      // Check line items validity
      for (let i = 0; i < items.length; i++) {
        if (!items[i].itemDescription.trim()) {
          message.error(`Line item #${i + 1} requires a valid description.`);
          return;
        }
        if (items[i].unitPrice < 0) {
          message.error(`Line item #${i + 1} unit price cannot be negative.`);
          return;
        }
      }

      setSubmitting(true);

      const payload = {
        title: values.title.trim(),
        company: values.company,
        deal: values.deal || undefined,
        contact: values.contact || undefined,
        validUntil: values.validUntil.toISOString(),
        currency: values.currency || 'QAR',
        items,
        termsAndConditions: values.termsAndConditions,
        notes: values.notes,
      };

      let saved: Quotation;
      if (isRevisionMode && quotationToEdit) {
        saved = await quotationService.reviseQuotation(quotationToEdit.id, payload);
        message.success(
          `Created revision v${saved.version} for proposal ${saved.quotationNumber}`
        );
      } else if (quotationToEdit) {
        saved = await quotationService.updateQuotation(quotationToEdit.id, payload);
        message.success(`Quotation ${saved.quotationNumber} updated successfully`);
      } else {
        saved = await quotationService.createQuotation(payload);
        message.success(`Quotation ${saved.quotationNumber} created successfully`);
      }

      onSuccess(saved);
      onClose();
    } catch (err: any) {
      if (err.errorFields) return;
      message.error(err.response?.data?.message || err.message || 'Failed to save quotation');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      title: '#',
      dataIndex: 'index',
      key: 'index',
      width: 45,
      render: (_: any, __: any, index: number) => (
        <span className="text-gray-400 font-mono text-xs">{index + 1}</span>
      ),
    },
    {
      title: 'Item / Service Description',
      dataIndex: 'itemDescription',
      key: 'itemDescription',
      width: 280,
      render: (val: string, _: any, index: number) => (
        <Input
          placeholder="e.g. Enterprise Cloud ERP License"
          value={val}
          onChange={(e) => handleItemFieldChange(index, 'itemDescription', e.target.value)}
          size="middle"
        />
      ),
    },
    {
      title: 'Code',
      dataIndex: 'productCode',
      key: 'productCode',
      width: 110,
      render: (val: string, _: any, index: number) => (
        <Input
          placeholder="SKU-001"
          value={val}
          onChange={(e) => handleItemFieldChange(index, 'productCode', e.target.value)}
          size="middle"
        />
      ),
    },
    {
      title: 'Qty',
      dataIndex: 'quantity',
      key: 'quantity',
      width: 80,
      render: (val: number, _: any, index: number) => (
        <InputNumber
          min={1}
          value={val}
          onChange={(num) => handleItemFieldChange(index, 'quantity', num || 1)}
          size="middle"
          className="w-full"
        />
      ),
    },
    {
      title: 'Unit Price (QAR)',
      dataIndex: 'unitPrice',
      key: 'unitPrice',
      width: 140,
      render: (val: number, _: any, index: number) => (
        <InputNumber
          min={0}
          step={100}
          value={val}
          onChange={(num) => handleItemFieldChange(index, 'unitPrice', num || 0)}
          formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
          parser={(v) => parseFloat(v?.replace(/\$\s?|(,*)/g, '') || '0')}
          size="middle"
          className="w-full"
        />
      ),
    },
    {
      title: 'Disc %',
      dataIndex: 'discountPercent',
      key: 'discountPercent',
      width: 85,
      render: (val: number, _: any, index: number) => (
        <InputNumber
          min={0}
          max={100}
          value={val}
          onChange={(num) => handleItemFieldChange(index, 'discountPercent', num || 0)}
          size="middle"
          className="w-full"
        />
      ),
    },
    {
      title: 'Tax %',
      dataIndex: 'taxPercent',
      key: 'taxPercent',
      width: 80,
      render: (val: number, _: any, index: number) => (
        <InputNumber
          min={0}
          max={100}
          value={val}
          onChange={(num) => handleItemFieldChange(index, 'taxPercent', num || 0)}
          size="middle"
          className="w-full"
        />
      ),
    },
    {
      title: 'Total (QAR)',
      dataIndex: 'lineTotal',
      key: 'lineTotal',
      width: 120,
      align: 'right' as const,
      render: (val: number) => (
        <span className="font-semibold text-gray-800">
          QAR {val.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </span>
      ),
    },
    {
      title: '',
      key: 'actions',
      width: 45,
      render: (_: any, __: any, index: number) => (
        <Button
          type="text"
          danger
          icon={<Trash2 size={16} />}
          onClick={() => handleRemoveItem(index)}
        />
      ),
    },
  ];

  return (
    <Modal
      title={
        <div className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <FileText className="text-blue-600" size={22} />
          {isRevisionMode
            ? `Create Revision Version (v${(quotationToEdit?.version || 1) + 1}) - ${quotationToEdit?.quotationNumber}`
            : quotationToEdit
            ? `Edit Quotation - ${quotationToEdit.quotationNumber} (v${quotationToEdit.version})`
            : 'Create New Commercial Proposal'}
        </div>
      }
      open={open}
      onCancel={onClose}
      width={1060}
      footer={
        <div className="flex items-center justify-between">
          <div className="text-left text-xs text-gray-500">
            {effectiveDiscountPercent > 15 ? (
              <span className="text-amber-600 font-medium">
                ⚠️ Requires Manager/Admin approval (Discount &gt; 15%)
              </span>
            ) : (
              <span className="text-emerald-600 font-medium">
                ✓ Standard approval tier (Discount &le; 15%)
              </span>
            )}
          </div>
          <Space>
            <Button onClick={onClose} disabled={submitting}>
              Cancel
            </Button>
            <Button type="primary" onClick={handleSubmit} loading={submitting}>
              {isRevisionMode
                ? 'Save Revision Version'
                : quotationToEdit
                ? 'Update Quotation'
                : 'Create Quotation'}
            </Button>
          </Space>
        </div>
      }
      destroyOnHidden
    >
      <Form form={form} layout="vertical" className="mt-4">
        {/* Core Metadata */}
        <Row gutter={16}>
          <Col span={16}>
            <Form.Item
              name="title"
              label="Quotation Proposal Title"
              rules={[{ required: true, message: 'Please enter quotation title' }]}
            >
              <Input placeholder="e.g. Enterprise Cloud ERP & Modernization Package" size="large" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="validUntil"
              label="Validity Expiration Date"
              rules={[{ required: true, message: 'Please specify expiration date' }]}
            >
              <DatePicker className="w-full" size="large" format="YYYY-MM-DD" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="company"
              label="Target Corporate Account"
              rules={[{ required: true, message: 'Corporate company account is required' }]}
            >
              <Select placeholder="Select client company" size="large" showSearch optionFilterProp="children">
                {companies.map((c) => (
                  <Option key={c.id} value={c.id}>
                    {c.name}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="deal" label="Associated Opportunity / Deal">
              <Select placeholder="Link to sales deal (optional)" size="large" allowClear showSearch optionFilterProp="children">
                {deals.map((d) => (
                  <Option key={d.id} value={d.id}>
                    {d.title} ({d.dealNumber})
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="contact" label="Primary Client Contact">
              <Select placeholder="Select recipient contact" size="large" allowClear showSearch optionFilterProp="children">
                {contacts.map((c) => (
                  <Option key={c.id} value={c.id}>
                    {c.fullName} ({c.email || c.companyName || 'Contact'})
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </Col>
        </Row>

        {/* Dynamic Line Items Section */}
        <div className="mt-4 mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator size={18} className="text-blue-600" />
            <h4 className="text-sm font-bold uppercase tracking-wider text-gray-700 m-0">
              Commercial Line Items & Service Pricing
            </h4>
          </div>
          <Button
            type="dashed"
            icon={<Plus size={16} />}
            onClick={handleAddItem}
            className="text-blue-600 border-blue-400"
          >
            Add Line Item
          </Button>
        </div>

        <Table
          dataSource={items}
          columns={columns}
          rowKey="id"
          pagination={false}
          size="small"
          bordered
          className="mb-4"
        />

        {/* Dynamic Discount Alert Banner */}
        {effectiveDiscountPercent > 15 && (
          <Alert
            message="High Discount Approval Threshold Triggered"
            description={
              <span>
                The effective proposal discount is <strong>{effectiveDiscountPercent}%</strong>, which
                exceeds the 15% standard threshold. This quotation will automatically enter{' '}
                <strong>'Pending Approval'</strong> and cannot be transmitted to the client until a Sales
                Manager or Administrator authorizes the pricing.
              </span>
            }
            type="warning"
            showIcon
            icon={<ShieldAlert size={20} className="text-amber-600" />}
            className="mb-4"
          />
        )}

        {/* Financial Recapitulation Card */}
        <Row gutter={16}>
          <Col span={13}>
            <Form.Item
              name="termsAndConditions"
              label="Commercial Terms & Conditions"
            >
              <TextArea
                rows={3}
                placeholder="Payment schedules, delivery timelines, SLA and warranty commitments..."
              />
            </Form.Item>
            <Form.Item name="notes" label="Internal Notes & Justifications">
              <TextArea rows={2} placeholder="Internal margin or pricing rationale..." />
            </Form.Item>
          </Col>

          <Col span={11}>
            <Card
              size="small"
              className="bg-slate-50 border border-slate-200 rounded-lg shadow-sm"
              title={<span className="font-semibold text-gray-800">Financial Valuation Summary</span>}
            >
              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Gross Subtotal:</span>
                  <span className="font-mono font-medium">
                    QAR {subtotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-amber-700">
                  <span>Total Discount ({effectiveDiscountPercent}%):</span>
                  <span className="font-mono font-medium">
                    - QAR {totalDiscount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Taxable Base:</span>
                  <span className="font-mono font-medium">
                    QAR {taxableAmount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Tax Amount:</span>
                  <span className="font-mono font-medium">
                    QAR {totalTax.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-300 flex justify-between text-base font-bold text-gray-900">
                  <span>Net Proposal Total:</span>
                  <span className="text-blue-800 font-mono text-lg">
                    QAR {grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>
            </Card>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};
