import { Button, Modal } from '@mantine/core'
import { useState } from 'react'

export function ScenarioSettings({
  available,
  onReset,
}: {
  available: boolean
  onReset: () => void
}) {
  const [opened, setOpened] = useState(false)
  const close = () => setOpened(false)

  return (
    <>
      <div className="settings-line">
        <span>
          {available
            ? 'Данные хранятся в этом браузере 7 дней после последнего изменения.'
            : 'Сохранение в этом браузере недоступно.'}
        </span>
        <Button
          variant="subtle"
          size="compact-sm"
          onClick={() => setOpened(true)}
        >
          Сбросить настройки
        </Button>
      </div>
      <Modal
        opened={opened}
        onClose={close}
        title="Вернуться к примеру?"
        centered
      >
        <p className="modal-copy">
          Введённые данные и настройки стратегии будут сброшены.
        </p>
        <div className="modal-actions">
          <Button variant="default" onClick={close}>
            Отмена
          </Button>
          <Button
            onClick={() => {
              onReset()
              close()
            }}
          >
            Сбросить
          </Button>
        </div>
      </Modal>
    </>
  )
}
