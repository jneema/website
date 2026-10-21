import { getCustomer } from "@/lib/customers";
import { subscription } from "@/lib/marketing";
import { customerOrders } from "@/lib/orders";
import { displayPhone } from "@/lib/validation";
import { CheckoutForm, type CheckoutDefaults } from "./CheckoutForm";

// Signed-in customers get their details (and last delivery address) filled in.
export default async function CheckoutPage() {
  const customer = await getCustomer();
  let defaults: CheckoutDefaults = { signedIn: false, subscribed: false };
  if (customer) {
    const [last] = await customerOrders(customer.id);
    const phone = customer.phone ?? last?.phone;
    defaults = {
      signedIn: true,
      subscribed: !!(await subscription(customer.email)),
      name: customer.name ?? last?.name,
      phone: phone ? displayPhone(phone) : undefined,
      email: customer.email,
      address: last?.address,
    };
  }
  return <CheckoutForm defaults={defaults} />;
}
