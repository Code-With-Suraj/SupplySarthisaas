import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { Home, ClipboardList } from 'lucide-react';
import {
  MobileBottomNavigation,
  MobileBottomSheet,
  MobileDataCard,
  MobileQuantityInput,
  MobileSearchBar,
  MobileStatusBadge,
} from '@/components/mobile';

let container: HTMLDivElement;
let root: Root;

function mount(element: React.ReactElement) {
  act(() => {
    root.render(element);
  });
}

describe('Mobile UI Components', () => {
  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => {
      root.unmount();
    });
    container.remove();
  });

  it('renders MobileStatusBadge with icon and formatted text', () => {
    mount(<MobileStatusBadge status="partially_delivered" />);
    expect(container.textContent).toContain('partially delivered');
    expect(container.querySelector('svg')).not.toBeNull();
  });

  it('renders MobileDataCard with fields and actions', () => {
    const onClick = vi.fn();
    mount(
      <MobileDataCard
        title="Green Kitchen Services"
        subtitle="ORD-1024"
        amount="₹4,850.00"
        fields={[{ label: 'Site', value: 'Noida Sector 62' }]}
        actions={<button onClick={onClick}>View</button>}
      />
    );
    expect(container.textContent).toContain('Green Kitchen Services');
    expect(container.textContent).toContain('₹4,850.00');
    expect(container.textContent).toContain('Noida Sector 62');
    const btn = container.querySelector('button');
    expect(btn).not.toBeNull();
    act(() => {
      btn!.click();
    });
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('supports decimal quantities in MobileQuantityInput', () => {
    const onChange = vi.fn();
    mount(<MobileQuantityInput value={1.5} step={0.5} unit="kg" label="Potato" onChange={onChange} />);
    const inc = container.querySelector<HTMLButtonElement>('button[aria-label="Increase Potato"]');
    const dec = container.querySelector<HTMLButtonElement>('button[aria-label="Decrease Potato"]');
    expect(inc).not.toBeNull();
    expect(dec).not.toBeNull();
    act(() => {
      inc!.click();
    });
    expect(onChange).toHaveBeenCalledWith(2);
    act(() => {
      dec!.click();
    });
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('filters and clears MobileSearchBar', () => {
    const onChange = vi.fn();
    mount(<MobileSearchBar value="Potato" onChange={onChange} resultCount={3} />);
    expect(container.textContent).toContain('3 results found');
    const clear = container.querySelector<HTMLButtonElement>('button[aria-label="Clear search"]');
    expect(clear).not.toBeNull();
    act(() => {
      clear!.click();
    });
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('closes MobileBottomSheet on Escape key', () => {
    const onClose = vi.fn();
    mount(
      <MobileBottomSheet open onClose={onClose} title="Filter Orders">
        <p>Filter content</p>
      </MobileBottomSheet>
    );
    expect(container.textContent).toContain('Filter Orders');
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('renders MobileBottomNavigation with badges and actions', () => {
    const onMore = vi.fn();
    mount(
      <MemoryRouter>
        <MobileBottomNavigation
          items={[
            { to: '/app', label: 'Home', icon: Home, end: true },
            { label: 'Orders', icon: ClipboardList, badge: 5, onClick: onMore },
          ]}
        />
      </MemoryRouter>
    );
    expect(container.textContent).toContain('Home');
    expect(container.textContent).toContain('5');
    const ordersBtn = container.querySelector('button');
    expect(ordersBtn).not.toBeNull();
    act(() => {
      ordersBtn!.click();
    });
    expect(onMore).toHaveBeenCalledTimes(1);
  });
});
