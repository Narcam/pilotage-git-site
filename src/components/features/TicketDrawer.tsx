import { useUi } from '../../hooks/useUi';
import { useWorkspace } from '../../hooks/useWorkspace';
import { Modal } from '../ui/Modal';
import { TicketForm } from './TicketForm';

/** Tiroir Side-Peek d'édition de ticket (Radix Dialog) avec liaison branche/commit et défense Drive. */
export function TicketDrawer() {
  const { active } = useUi();
  const { data } = useWorkspace();
  if (active?.type !== 'ticket' || !data) return null;

  const ticket = data.ticketsFile.tickets.find((item) => item.id === active.ticketId);
  if (!ticket) return null;

  return (
    <Modal
      variant="drawer"
      title={`Ticket ${ticket.id}`}
      description="Édition détaillée du ticket et liaison éventuelle à une branche et un commit du relevé Git."
    >
      <TicketForm key={ticket.id} ticket={ticket} />
    </Modal>
  );
}
