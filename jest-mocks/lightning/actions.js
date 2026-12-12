// Jest mock for lightning/actions, which sfdx-lwc-jest does not stub.
export const CloseActionScreenEventName = "close";

export class CloseActionScreenEvent extends CustomEvent {
  constructor() {
    super(CloseActionScreenEventName, { bubbles: true, composed: true });
  }
}
