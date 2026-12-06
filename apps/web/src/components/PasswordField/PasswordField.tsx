import { forwardRef, useState, type ComponentProps } from 'react';
import Field from '@/components/Field/Field';
import Icon from '@/components/Icon/Icon';
import cls from './PasswordField.module.css';

type Props = Omit<ComponentProps<typeof Field>, 'type' | 'trailing'>;

/** A password field with an eye button to show what was typed */
const PasswordField = forwardRef<HTMLInputElement, Props>(function PasswordField(props, ref) {
    const [shown, setShown] = useState(false);

    return (
        <Field
            ref={ref}
            type={shown ? 'text' : 'password'}
            trailing={
                <button
                    type="button"
                    className={cls.toggle}
                    aria-label={shown ? 'Hide password' : 'Show password'}
                    aria-pressed={shown}
                    onClick={() => setShown((value) => !value)}
                >
                    <Icon name={shown ? 'eyeOff' : 'eye'} />
                </button>
            }
            {...props}
        />
    );
});

export default PasswordField;
