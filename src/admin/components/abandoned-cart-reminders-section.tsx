import {
  Container,
  Heading,
  StatusBadge,
  Table,
  Text,
  Tooltip,
} from "@medusajs/ui";
import { useTranslation } from "react-i18next";
import type { AbandonedCart, AbandonedCartReminderStatus } from "../lib/types";
import { formatDate } from "../lib/utils";

const COLORS: Record<AbandonedCartReminderStatus, "green" | "red" | "grey"> = {
  sent: "green",
  failed: "red",
  skipped: "grey",
};

// Every reminder attempt, oldest first. A failed one shows its error on hover.
export const AbandonedCartRemindersSection = ({
  abandonedCart,
}: {
  abandonedCart: AbandonedCart;
}) => {
  const { t, i18n } = useTranslation();
  const reminders = [...(abandonedCart.reminders ?? [])].sort(
    (a, b) =>
      a.step - b.step ||
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
  );

  return (
    <Container className="divide-y p-0">
      <div className="px-6 py-4">
        <Heading level="h2">{t("topojsAbandonedCart.reminders.title")}</Heading>
      </div>
      {reminders.length ? (
        <Table>
          <Table.Header>
            <Table.Row>
              <Table.HeaderCell>
                {t("topojsAbandonedCart.reminders.title")}
              </Table.HeaderCell>
              <Table.HeaderCell>
                {t("topojsAbandonedCart.reminders.date")}
              </Table.HeaderCell>
              <Table.HeaderCell>
                {t("topojsAbandonedCart.reminders.template")}
              </Table.HeaderCell>
              <Table.HeaderCell>
                {t("topojsAbandonedCart.reminders.status")}
              </Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {reminders.map((reminder) => {
              const badge = (
                <StatusBadge color={COLORS[reminder.status]}>
                  {t(
                    `topojsAbandonedCart.reminders.statuses.${reminder.status}`,
                  )}
                </StatusBadge>
              );

              return (
                <Table.Row key={reminder.id}>
                  <Table.Cell>
                    {t("topojsAbandonedCart.reminders.reminder", {
                      number: reminder.step + 1,
                    })}
                  </Table.Cell>
                  <Table.Cell>
                    {formatDate(reminder.created_at, i18n.language)}
                  </Table.Cell>
                  <Table.Cell>{reminder.template ?? "-"}</Table.Cell>
                  <Table.Cell>
                    {reminder.error ? (
                      <Tooltip content={reminder.error}>{badge}</Tooltip>
                    ) : (
                      badge
                    )}
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table>
      ) : (
        <div className="px-6 py-4">
          <Text size="small" className="text-ui-fg-subtle">
            {t("topojsAbandonedCart.reminders.empty")}
          </Text>
        </div>
      )}
    </Container>
  );
};
