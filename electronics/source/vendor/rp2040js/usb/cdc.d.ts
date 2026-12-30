import { RPUSBController } from '../peripherals/usb.js';
import { FIFO } from '../utils/fifo.js';
export declare function extractEndpointNumbers(descriptors: ArrayLike<number>): {
    in: number;
    out: number;
};
export declare class USBCDC {
    readonly usb: RPUSBController;
    readonly txFIFO: FIFO;
    onSerialData?: (buffer: Uint8Array) => void;
    onDeviceConnected?: () => void;
    private initialized;
    private descriptorsSize;
    private descriptors;
    private outEndpoint;
    private inEndpoint;
    /** Size of an OUT transfer the device armed while we had no data to send. */
    private pendingReadSize;
    constructor(usb: RPUSBController);
    private completeRead;
    private cdcSetControlLineState;
    sendSerialByte(data: number): void;
}
