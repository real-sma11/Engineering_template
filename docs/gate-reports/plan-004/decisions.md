# Three decisions before hybrid qualification

[Plan 004](../../plans/004_hybrid_qualification.md) is proposed. No option below is approved. The current preview remains supervised. These choices affect future users and can be answered together, for example with 1a, 2a and 3a.

### 1. May protected work continue offline if release approval can no longer be confirmed?

A bundled copy currently allows offline recovery. If a release is withdrawn while a machine is disconnected, the machine may still trust it. The owner sets how much delay is acceptable.

- **a. Require fresh approval for protected work.** Offline repair and inspection remain available. Users may need to reconnect or import independently verified current approval information before working.
- **b. Allow a limited offline period.** Users can keep working longer but may run a withdrawn release until that period ends. Specify the maximum period before design review.

I recommend **a** for the pilot. Test loss of connectivity and withdrawal together.

### 2. What should happen when a guard cannot understand a protected request?

The current Claude behavior can allow malformed events. A client update could change the event format and leave protection uncertain.

- **a. Deny the request on both hybrid clients.** A harmless action may need repeating after repair. The operator gets a reason and recovery steps.
- **b. Keep legacy Claude behavior in supervised use.** This reduces interruptions but leaves that profile ineligible for unattended work.

I recommend **a** and a pilot record of false denials. Keep the stock installation as the control.

### 3. Who can approve or withdraw a release?

The preview relies on review of each project's lock and code. A shared approval can affect several projects. Decide who may make that trust decision.

- **a. Owner only, after independent review.** Fewer people hold release authority. A fix can wait for the owner.
- **b. Named maintainers with independent approval.** Coverage improves when the owner is away. Access changes and revocations need an audit trail and a tested recovery procedure.

I recommend **a** for the initial trial. Revisit delegation before wider use. Neither choice authorizes a release, changes any account or permits a merge.
