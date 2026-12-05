import cls from './Spinner.module.css';

/** Sits inside a button while it waits; the button text says what is happening. */
export default function Spinner() {
    return <span className={cls.spinner} aria-hidden="true" />;
}
