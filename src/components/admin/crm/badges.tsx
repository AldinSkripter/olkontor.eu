import { Badge } from '@/components/admin/ui';
import { CUSTOMER_STATUS_LABEL, EMAIL_STATUS_LABEL, INQUIRY_STATUS_LABEL, MESSAGE_STATUS_LABEL, SOURCE_LABEL } from '@/lib/labels';
import type { CustomerStatus, EmailStatus, InquiryStatus, MessageStatus, SourceCategory } from '@/generated/prisma/enums';

export function InquiryStatusBadge({ status }: { status: InquiryStatus }) {
  const tone = status === 'NEU' ? 'gold' : status === 'SPAM' ? 'red' : status === 'ERLEDIGT' ? 'dark' : status === 'ARCHIVIERT' ? 'neutral' : 'blue';
  return <Badge tone={tone}>{INQUIRY_STATUS_LABEL[status]}</Badge>;
}

export function CustomerStatusBadge({ status }: { status: CustomerStatus }) {
  const tone =
    status === 'AKTIV' || status === 'ANGEBOT_ANGENOMMEN'
      ? 'dark'
      : status === 'NEU'
        ? 'gold'
        : status === 'KEIN_INTERESSE' || status === 'ABGELEHNT'
          ? 'red'
          : status === 'ARCHIVIERT'
            ? 'neutral'
            : 'blue';
  return <Badge tone={tone}>{CUSTOMER_STATUS_LABEL[status]}</Badge>;
}

export function MessageStatusBadge({ status }: { status: MessageStatus }) {
  const tone = status === 'NEU' ? 'gold' : status === 'BEANTWORTET' ? 'dark' : 'neutral';
  return <Badge tone={tone}>{MESSAGE_STATUS_LABEL[status]}</Badge>;
}

export function MailStatusBadge({ status }: { status: EmailStatus }) {
  return <Badge tone={status === 'SENT' ? 'dark' : status === 'FAILED' ? 'red' : 'neutral'}>{EMAIL_STATUS_LABEL[status]}</Badge>;
}

export function SourceBadge({ source }: { source: SourceCategory }) {
  return <Badge tone={source === 'GOOGLE_ADS' ? 'gold' : 'neutral'}>{SOURCE_LABEL[source]}</Badge>;
}
